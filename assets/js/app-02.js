"use strict";
/* YYYY-MM-DD of a Date in the visitor's own time zone (toISOString would give the UTC day, which is off by one for most of the world). */
function localISO(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
/* ---------- Batch 24: interface language, in depth ----------
   Language lives in the header (the language button next to search,
   opening the language modal) and in the Settings view (#langSel);
   both drive setLanguage() in script 1. Picking a language translates
   the interface chrome (nav, hero, headings, buttons, categories,
   settings, footer, library labels) and the choice is remembered in
   this browser (stackpile_lang_v1, Batch 8). Tool names/descriptions
   stay English: no assets/i18n-<lang>.js ships yet (TOOL_I18N_FILES
   is empty) — copy must not claim otherwise. Results a tool produces stay
   as they are; translating text itself is what the language tools are
   for (AI Translation, Language Detector, Kokoro speech). */
var I18N={
en:{tagline:"Data-stack toolkit",pageTitle:"Stackpile",navHome:"Home",navAll:"All tools",navDir:"Directory",navRes:"Research",navSettings:"Settings",searchPh:"Search the pile…",heroH:"Every tool for work and life. <span class=\"hl\">One pile, on your device.</span>",universalDrop:"Universal drop",dropTitle:"Drop anything",dropSub:"We’ll figure out what it is.",chooseFile:"Choose file",pasteBtn:"Paste",localNote:"Nothing leaves this device",quickActions:"Quick actions",mostUsed:"Most used",commonTasks:"Common tasks",categories:"Categories",toolsCount:"{n} tools",allToolsN:"All {n} tools →",featured:"Featured",popular:"Popular",filterPh:"Filter tools in this category…",sortRecommended:"Recommended",sortPopular:"Popular",sortRecent:"Recently used",sortAZ:"A–Z",privacyH:"Private by design",privacy1:"Nothing is uploaded — every tool runs on this device, in this tab.",privacy2:"No account, and your files and text are never tracked or logged.",privacy3:"Favorites, recents and settings are remembered in this browser only — nothing is sent anywhere, and Clear data in Settings wipes them.",faqH:"Questions",faq1q:"Is Stackpile really free?",faq1a:"Yes. Every tool runs in your browser, so there is no server bill to pass on — no account, no watermark, no per-file limits.",faq2q:"Where do my files go?",faq2a:"Nowhere. Files are processed on your device and never uploaded. Only small preferences (favorites, recents, settings, language) are remembered in this browser, and Clear data in Settings wipes them.",faq3q:"Why do some AI tools download a model first?",faq3a:"The AI tools run open models on your device. The first run downloads the model — its size is stated on the tool — and after that it works in the tab, offline.",faq4q:"Can I use Stackpile offline?",faq4a:"Once the page has loaded, most tools keep working without a connection, because everything runs locally. AI tools also need their one-time model download first.",faq5q:"Which tools are partial?",faq5a:"A few say “Partial” on the tool itself — video conversion re-encodes in real time, and PDF to Word rebuilds headings, tables and images as a clean re-layout rather than an exact photocopy. Scanned pages are read by the in-tool OCR fallback in PDF to Word, PDF to Excel and Extract Text, up to 20 scanned pages per run. Each tool is labelled on its own page where a limit applies.",footFav:"Favorites",footRecent:"Recent",back:"← Back",inputL:"Input",outputL:"Output",runBtn:"Run",runningL:"Running…",loadSample:"Load sample",clearBtn:"Clear",copyOutput:"Copy output",downloadOutput:"Download output",howToUse:"How to use",howInput:"Input",howOutput:"Output",howCopy:"Copy",howCopied:"Copied ✓",howT1:"Paste or type your input in the Input box — or tap “Load sample” to start from the built-in example.",howT2:"Press “Run” (or Ctrl+Enter). Everything runs locally in your browser.",howT3:"Read the result in the Output box.",howT4:"Tap “Copy output” to copy it, or “Download output” to save it as a text file.",howW1:"Use the controls in the panel above — this tool is live and interactive, there is no Run step.",howW2:"Anything it produces (a file, a preview, a timer) updates right there in the panel.",howW3:"Where the tool offers a download, the button appears in the panel or in the Download bar under it.",howI1:"Choose an image with the picker above, or drag & drop it onto this panel.",howI2:"Set the options the tool shows (max width, quality).",howI3:"Press the Run button — the image is processed on your device, never uploaded.",howI4:"The result appears in the panel with its own “Download” button — tap it to save.",howF1:"Choose the file(s) with the picker above, or drag & drop them onto this panel.",howF1multi:" This tool accepts multiple files.",howF2:"Set any options the tool shows — they appear under the picker.",howF3:"Press the Run button. Processing happens on your device; nothing is uploaded.",howF4:"When it finishes, tap the “⬇ Download …” button in the Download bar under the panel to save your file.",howInText:"Text typed or pasted into the Input box.",howInTextSample:" This tool opens with a sample already loaded and run.",howOutText:"Text in the Output box — copy it, or download it as a .txt file.",howInWidget:"Whatever the panel asks for — text, files, or just the on-screen controls.",howOutWidget:"A live result in the panel — a preview, a timer, or a downloadable file.",howInImage:"One image file from your device (PNG, JPG, WebP and the other formats your browser can open).",howOutImage:"A processed image, previewed in the panel, saved with the Download button under the preview.",howInFile:"File(s) from your device",howAccepts:" — accepts: ",howAnyType:" — any file type",howOutPdf:"A new PDF file, delivered by the tap-to-download button in the Download bar under the panel.",howOutFile:"A processed file, delivered by the tap-to-download button in the Download bar under the panel; some tools also show a report in the result area.",howExSample:"Example — the sample this tool works with",howBuilt:"How it is built",howCode:"The code this tool runs",howSampleIn:"— Sample input —",howOutputMark:"— Output —",howNoInput:"(no input needed — this tool works from its options alone)",howNoSample:"(paste your own input — this tool has no built-in sample)",howPressRun:"(press Run — the result appears here and in the Output box)",chooseImageL:"Choose an image — or drag & drop it onto this panel",chooseFilesL:"Choose file(s) — or drag & drop them onto this panel",maxWidthL:"Max width (px)",qualityL:"JPEG / WebP quality",dlReady:"Your file is ready — tap Download to save it:",libTitle:"Your library",libDesc:"Tools you opened recently and tools you starred — remembered in this browser on this device. On a shared device, clear them in Settings before handing it over.",recentH:"Recent",favH:"Favorites",libEmptyRecent:"Nothing yet — tools you open will show up here.",libEmptyFav:"Nothing pinned yet — tap the star on any tool to keep it here.",wbHeadSub:"{n} tools — pick one and run it here",dirHeadSub:"{n} data-stack tools",settingsDesc:"Saved in this browser on this device — they survive a reload. On a shared device, anyone using this browser profile can see them; Clear data below removes everything.",setThemeH:"Theme",setThemeSub:"Cream is the classic Stackpile look; Dark rests your eyes at night.",themeCream:"Cream",themeDark:"Dark",setDefCatH:"Default category",setDefCatSub:"Open the workbench at this category’s first tool.",defCatOpt:"Workbench default (JSON Formatter)",setImgQH:"Image download quality",setImgQSub:"Default JPEG quality used by the image tools.",imgQ60:"60% — smallest files",imgQ80:"80% — balanced",imgQ92:"92% — best quality",setAiH:"On-device AI models",setAiSub:"AI tools download their model the first time they run. Auto lets a tool start downloading as soon as it opens with its sample; On Run waits until you press Run.",aiAutoL:"Auto",aiManualL:"On Run only",setFavH:"Favorites",setFavSub:"Clear every tool you pinned as a favorite.",setRecentH:"Recent",setRecentSub:"Clear the list of tools you opened recently.",clearFavBtn:"Clear favorites",clearRecentBtn:"Clear recent",footerText:"Snowflake credit prices vary by edition and region — the calculator uses the per-credit price you enter.",priceAny:"Any pricing",priceOpen:"Open source",priceFree:"Free tier",pricePaid:"Paid",priceFreemium:"Freemium",allCats:"All categories",dirEmptyT:"No directory tools match — try a different search or category.",useInHouse:"Use in-house →",bestFor:"Best for:",noMatch:"No utility matches.",catPrefix:"Category: ",chooseFirst:"Choose a file first.",chooseImageFirst:"Choose an image first.",selectedMsg:"Selected: {names} — now press Run.",doneMsg:"Done.",copiedMsg:"Output copied.",nothingCopy:"Nothing to copy yet — run the tool first.",nothingDl:"Nothing to download yet — run the tool first.",sampleNone:"This tool has no sample — paste your own input above, or just press Run if it works from the options alone.",aiSampleNote:"Sample loaded. Model downloads are set to “On Run only” in Settings — press Run when you are ready to download this tool’s model.",dzDrag:"Drag & drop file(s) here, or",dzBrowse:"Browse",dzPaste:"Paste",dzClear:"Clear",dzDone:"Done — your result is ready below.",dzWorking:"Working…",pressCtrlV:"Press Ctrl+V to paste",langLabel:"Language",langNote:"Headings, buttons and categories switch to the language you pick, and your choice is remembered in this browser. Interface, tool names and descriptions switch instantly in Hindi, Telugu and Spanish; full article text uses the one-time on-device model download. Results a tool produces stay as they are. For translating text itself, use the language tools:",langModalTitle:"Choose your language",langSearchPh:"Search languages…",langModalNote:"Headings, buttons and categories switch to the language you pick, and your choice is remembered in this browser. Interface, tool names and descriptions switch instantly in Hindi, Telugu and Spanish; full article text uses the one-time on-device model download. Tool results stay as they are.",imgCompress:"Compress image",imgPixelate:"Pixelate image",imgSharpen:"Sharpen image",imgRound:"Round corners",imgBmp:"Convert to BMP",imgAscii:"Make ASCII art",imgSplit:"Split image",imgWatermark:"Add watermark",imgFavicon:"Make favicon set",imgBlur:"Blur image",imgCrop:"Crop image",imgStripMeta:"Remove metadata",imgFx:"Apply effect",imgCbSim:"Simulate colour vision",imgCircle:"Crop to circle",imgBorder:"Add border & frame",imgCaption:"Add caption bar",imgBgRemove:"Remove background",imgSig:"Extract signature",imgWinFrame:"Add window frame",imgSocialSizes:"Make social sizes",imgBrowserMock:"Add browser frame",imgPhoneMock:"Add phone frame",imgBeautify:"Beautify image",imgBase64:"Convert to Base64",imgConvert:"Convert image",imgResize:"Resize image",imgGrayscale:"Convert to greyscale",imgRotate:"Rotate 90°",imgFlip:"Flip horizontally",imgPalette:"Extract palette",imgWebp:"Convert to WebP",imgCropSq:"Crop to square",imgInvert:"Invert colours",imgMeme:"Make meme",imgApply:"Apply edits",imgFrameShot:"Frame screenshot",imgSocial:"Make social image",imgFrameDevice:"Frame in device",imgRedact:"Redact region"},
es:{tagline:"Herramientas de datos",pageTitle:"Stackpile",navHome:"Inicio",navAll:"Todas las herramientas",navDir:"Directorio",navRes:"Investigación",navSettings:"Ajustes",searchPh:"Busca en la pila…",heroH:"Trabaja con archivos y datos, <span class=\"hl\">sin subirlos a ningún sitio.</span>",universalDrop:"Suelta universal",dropTitle:"Suelta lo que sea",dropSub:"Nosotros averiguamos qué es.",chooseFile:"Elegir archivo",pasteBtn:"Pegar",localNote:"Nada sale de este dispositivo",quickActions:"Acciones rápidas",mostUsed:"Más usados",commonTasks:"Tareas comunes",categories:"Categorías",toolsCount:"{n} herramientas",allToolsN:"Todas las {n} herramientas →",featured:"Destacadas",popular:"Populares",filterPh:"Filtrar herramientas de esta categoría…",sortRecommended:"Recomendadas",sortPopular:"Populares",sortRecent:"Usadas recientemente",sortAZ:"A–Z",privacyH:"Privado por diseño",privacy1:"No se sube nada: cada herramienta funciona en este dispositivo, en esta pestaña.",privacy2:"Sin cuenta, y tus archivos y textos nunca se rastrean ni se registran.",privacy3:"Favoritos, recientes y ajustes se recuerdan solo en este navegador: no se envía nada a ningún sitio, y Borrar datos en Ajustes los elimina.",faqH:"Preguntas",faq1q:"¿Stackpile es realmente gratis?",faq1a:"Sí. Cada herramienta funciona en tu navegador, así que no hay factura de servidor que trasladarte: sin cuenta, sin marca de agua, sin límites por archivo.",faq2q:"¿Adónde van mis archivos?",faq2a:"A ninguna parte. Los archivos se procesan en tu dispositivo y nunca se suben. Solo se recuerdan pequeñas preferencias (favoritos, recientes, ajustes, idioma) en este navegador, y Borrar datos en Ajustes las elimina.",faq3q:"¿Por qué algunas herramientas de IA descargan primero un modelo?",faq3a:"Las herramientas de IA ejecutan modelos abiertos en tu dispositivo. El primer uso descarga el modelo — su tamaño se indica en la herramienta — y después funciona en la pestaña, sin conexión.",faq4q:"¿Puedo usar Stackpile sin conexión?",faq4a:"Una vez cargada la página, la mayoría de las herramientas sigue funcionando sin conexión, porque todo se ejecuta localmente. Las herramientas de IA también necesitan primero su descarga única del modelo.",faq5q:"¿Qué herramientas son parciales?",faq5a:"Algunas dicen «Parcial» en la propia herramienta: la conversión de vídeo se recodifica en tiempo real, y PDF a PPTX conserva el texto, no el diseño. La vista de Investigación enumera exactamente qué se incluye y qué no.",footFav:"Favoritos",footRecent:"Recientes",back:"← Atrás",inputL:"Entrada",outputL:"Salida",runBtn:"Ejecutar",runningL:"Ejecutando…",loadSample:"Cargar ejemplo",clearBtn:"Limpiar",copyOutput:"Copiar salida",downloadOutput:"Descargar salida",howToUse:"Cómo se usa",howInput:"Entrada",howOutput:"Salida",howCopy:"Copiar",howCopied:"Copiado ✓",howT1:"Pega o escribe tu entrada en el cuadro Entrada, o toca «Cargar ejemplo» para partir del ejemplo integrado.",howT2:"Pulsa «Ejecutar» (o Ctrl+Intro). Todo se ejecuta localmente en tu navegador.",howT3:"Lee el resultado en el cuadro Salida.",howT4:"Toca «Copiar salida» para copiarlo, o «Descargar salida» para guardarlo como archivo de texto.",howW1:"Usa los controles del panel superior: esta herramienta es interactiva y en vivo, no hay paso de Ejecutar.",howW2:"Todo lo que produce (un archivo, una vista previa, un temporizador) se actualiza ahí mismo, en el panel.",howW3:"Donde la herramienta ofrece una descarga, el botón aparece en el panel o en la barra verde de descarga debajo.",howI1:"Elige una imagen con el selector de arriba, o arrástrala y suéltala sobre este panel.",howI2:"Ajusta las opciones que muestra la herramienta (ancho máximo, calidad).",howI3:"Pulsa el botón Ejecutar: la imagen se procesa en tu dispositivo, nunca se sube.",howI4:"El resultado aparece en el panel con su propio botón «Descargar»: tócalo para guardar.",howF1:"Elige el/los archivo(s) con el selector de arriba, o arrástralos y suéltalos sobre este panel.",howF1multi:" Esta herramienta acepta varios archivos.",howF2:"Ajusta las opciones que muestra la herramienta: aparecen bajo el selector.",howF3:"Pulsa el botón Ejecutar. El procesamiento ocurre en tu dispositivo; no se sube nada.",howF4:"Cuando termine, toca el botón «⬇ Descargar…» de la barra verde bajo el panel para guardar tu archivo.",howInText:"Texto escrito o pegado en el cuadro Entrada.",howInTextSample:" Esta herramienta se abre con un ejemplo ya cargado y ejecutado.",howOutText:"Texto en el cuadro Salida: cópialo o descárgalo como archivo .txt.",howInWidget:"Lo que pida el panel: texto, archivos o simplemente los controles en pantalla.",howOutWidget:"Un resultado en vivo en el panel: una vista previa, un temporizador o un archivo descargable.",howInImage:"Un archivo de imagen de tu dispositivo (PNG, JPG, WebP y los demás formatos que tu navegador puede abrir).",howOutImage:"Una imagen procesada, con vista previa en el panel, que se guarda con el botón Descargar bajo la vista previa.",howInFile:"Archivo(s) de tu dispositivo",howAccepts:" — acepta: ",howAnyType:" — cualquier tipo de archivo",howOutPdf:"Un nuevo archivo PDF, entregado por el botón de descarga de la barra verde bajo el panel.",howOutFile:"Un archivo procesado, entregado por el botón de descarga de la barra verde bajo el panel; algunas herramientas también muestran un informe en el área de resultados.",howExSample:"Ejemplo: el ejemplo con el que trabaja esta herramienta",howBuilt:"Cómo está construida",howCode:"El código que ejecuta esta herramienta",howSampleIn:"— Entrada de ejemplo —",howOutputMark:"— Salida —",howNoInput:"(no hace falta entrada: esta herramienta funciona solo con sus opciones)",howNoSample:"(pega tu propia entrada: esta herramienta no tiene ejemplo integrado)",howPressRun:"(pulsa Ejecutar: el resultado aparece aquí y en el cuadro Salida)",chooseImageL:"Elige una imagen, o arrástrala y suéltala sobre este panel",chooseFilesL:"Elige archivo(s), o arrástralos y suéltalos sobre este panel",maxWidthL:"Ancho máx. (px)",qualityL:"Calidad JPEG",dlReady:"Tu archivo está listo: toca para descargar:",libTitle:"Tu biblioteca",libDesc:"Herramientas que abriste recientemente y herramientas que marcaste: se recuerdan en este navegador, en este dispositivo. En un dispositivo compartido, bórralas en Ajustes antes de entregarlo.",recentH:"Recientes",favH:"Favoritos",libEmptyRecent:"Nada todavía: las herramientas que abras aparecerán aquí.",libEmptyFav:"Nada fijado todavía: toca la estrella de cualquier herramienta para guardarla aquí.",wbHeadSub:"{n} herramientas: elige una y ejecútala aquí",dirHeadSub:"{n} herramientas del stack de datos: cada una se abre en casa",settingsDesc:"Se guardan en este navegador, en este dispositivo, y sobreviven a una recarga. En un dispositivo compartido, quien use este perfil del navegador puede verlos; Borrar datos, abajo, lo elimina todo.",setThemeH:"Tema",setThemeSub:"Crema es el aspecto clásico de Stackpile; Oscuro descansa la vista de noche.",themeCream:"Crema",themeDark:"Oscuro",setDefCatH:"Categoría por defecto",setDefCatSub:"Abre el banco de trabajo en la primera herramienta de esta categoría.",defCatOpt:"Predeterminado (Formateador JSON)",setImgQH:"Calidad de descarga de imágenes",setImgQSub:"Calidad JPEG por defecto que usan las herramientas de imagen.",imgQ60:"60% — archivos más pequeños",imgQ80:"80% — equilibrado",imgQ92:"92% — mejor calidad",setAiH:"Modelos de IA en el dispositivo",setAiSub:"Las herramientas de IA descargan su modelo la primera vez que se ejecutan. Automático permite que una herramienta empiece a descargar en cuanto se abre con su ejemplo; Al ejecutar espera a que pulses Ejecutar.",aiAutoL:"Automático",aiManualL:"Solo al ejecutar",setFavH:"Favoritos",setFavSub:"Borra todas las herramientas que fijaste como favoritas.",setRecentH:"Recientes",setRecentSub:"Borra la lista de herramientas que abriste recientemente.",clearFavBtn:"Borrar favoritos",clearRecentBtn:"Borrar recientes",footerText:"Todo en esta página funciona en tu navegador: las herramientas del banco y el generador interno de cada herramienta del directorio. Los enlaces a sitios oficiales se conservan solo como enlace secundario para documentación y registro. Los precios de crédito de Snowflake varían por edición y región: la calculadora usa el precio por crédito que introduces.",priceAny:"Cualquier precio",priceOpen:"Código abierto",priceFree:"Nivel gratuito",pricePaid:"De pago",priceFreemium:"Freemium",allCats:"Todas las categorías",dirEmptyT:"Ninguna herramienta del directorio coincide: prueba otra búsqueda o categoría.",useInHouse:"Usar en casa →",bestFor:"Ideal para:",noMatch:"Ninguna herramienta coincide.",catPrefix:"Categoría: ",chooseFirst:"Elige primero un archivo.",chooseImageFirst:"Elige primero una imagen.",selectedMsg:"Seleccionado: {names} — ahora pulsa Ejecutar.",doneMsg:"Listo.",copiedMsg:"Salida copiada.",nothingCopy:"Nada que copiar todavía: ejecuta primero la herramienta.",nothingDl:"Nada que descargar todavía: ejecuta primero la herramienta.",sampleNone:"Esta herramienta no tiene ejemplo: pega tu propia entrada arriba, o pulsa Ejecutar si funciona solo con las opciones.",aiSampleNote:"Ejemplo cargado. La descarga de modelos está en «Solo al ejecutar» en Ajustes: pulsa Ejecutar cuando estés listo para descargar el modelo de esta herramienta.",dzDrag:"Arrastra y suelta archivo(s) aquí, o",dzBrowse:"Examinar",dzPaste:"Pegar",dzClear:"Limpiar",dzDone:"Listo: tu resultado está abajo.",dzWorking:"Trabajando…",pressCtrlV:"Pulsa Ctrl+V para pegar",langLabel:"Idioma",langNote:"Los títulos, botones y categorías cambian al idioma que elijas, y tu elección se recuerda en este navegador. Los nombres y descripciones de las herramientas quedan en inglés por ahora, y los resultados quedan como están. Para traducir texto, usa las herramientas de idioma:",langModalTitle:"Elige tu idioma",langSearchPh:"Buscar idiomas…",langModalNote:"Los títulos, botones y categorías cambian al idioma que elijas, y tu elección se recuerda en este navegador. Los nombres y descripciones de las herramientas quedan en inglés por ahora. Los resultados quedan como están.",imgCompress:"Comprimir imagen",imgBase64:"Convertir a Base64",imgConvert:"Convertir imagen",imgResize:"Redimensionar imagen",imgGrayscale:"Convertir a escala de grises",imgRotate:"Girar 90°",imgFlip:"Voltear horizontalmente",imgPalette:"Extraer paleta",imgWebp:"Convertir a WebP",imgCropSq:"Recortar a cuadrado",imgInvert:"Invertir colores",imgMeme:"Crear meme",imgApply:"Aplicar ediciones",imgFrameShot:"Enmarcar captura",imgSocial:"Crear imagen social",imgFrameDevice:"Enmarcar en dispositivo",imgRedact:"Ocultar región"},
fr:{tagline:"Outils data",pageTitle:"Stackpile",navHome:"Accueil",navAll:"Tous les outils",navDir:"Annuaire",navRes:"Recherche",navSettings:"Réglages",searchPh:"Rechercher dans la pile…",heroH:"Travaillez vos fichiers et vos données <span class=\"hl\">sans les téléverser.</span>",universalDrop:"Dépôt universel",dropTitle:"Déposez n’importe quoi",dropSub:"On devine ce que c’est.",chooseFile:"Choisir un fichier",pasteBtn:"Coller",localNote:"Rien ne quitte cet appareil",quickActions:"Actions rapides",mostUsed:"Les plus utilisés",commonTasks:"Tâches courantes",categories:"Catégories",toolsCount:"{n} outils",allToolsN:"Tous les {n} outils →",featured:"À la une",popular:"Populaires",filterPh:"Filtrer les outils de cette catégorie…",sortRecommended:"Recommandés",sortPopular:"Populaires",sortRecent:"Récemment utilisés",sortAZ:"A–Z",privacyH:"Privé par conception",privacy1:"Rien n’est téléversé : chaque outil fonctionne sur cet appareil, dans cet onglet.",privacy2:"Aucun compte, et vos fichiers et textes ne sont jamais suivis ni journalisés.",privacy3:"Favoris, récents et réglages sont mémorisés dans ce navigateur uniquement — rien n’est envoyé nulle part, et Effacer les données dans les Réglages les supprime.",faqH:"Questions",faq1q:"Stackpile est-il vraiment gratuit ?",faq1a:"Oui. Chaque outil fonctionne dans votre navigateur, il n’y a donc aucune facture de serveur à vous refiler : aucun compte, aucun filigrane, aucune limite par fichier.",faq2q:"Où vont mes fichiers ?",faq2a:"Nulle part. Les fichiers sont traités sur votre appareil et jamais téléversés. Seules de petites préférences (favoris, récents, réglages, langue) sont mémorisées dans ce navigateur, et Effacer les données dans les Réglages les supprime.",faq3q:"Pourquoi certains outils d’IA téléchargent-ils d’abord un modèle ?",faq3a:"Les outils d’IA exécutent des modèles ouverts sur votre appareil. La première utilisation télécharge le modèle — sa taille est indiquée sur l’outil — et ensuite il fonctionne dans l’onglet, hors ligne.",faq4q:"Puis-je utiliser Stackpile hors ligne ?",faq4a:"Une fois la page chargée, la plupart des outils continuent de fonctionner sans connexion, car tout s’exécute localement. Les outils d’IA ont aussi besoin de leur téléchargement unique de modèle au préalable.",faq5q:"Quels outils sont partiels ?",faq5a:"Quelques-uns indiquent « Partiel » sur l’outil lui-même : la conversion vidéo se ré-encode en temps réel, et PDF vers PPTX conserve le texte, pas la mise en page. La vue Recherche liste exactement ce qui est livré et ce qui ne l’est pas.",footFav:"Favoris",footRecent:"Récents",back:"← Retour",inputL:"Entrée",outputL:"Sortie",runBtn:"Exécuter",runningL:"Exécution…",loadSample:"Charger l’exemple",clearBtn:"Effacer",copyOutput:"Copier la sortie",downloadOutput:"Télécharger la sortie",howToUse:"Mode d’emploi",howInput:"Entrée",howOutput:"Sortie",howCopy:"Copier",howCopied:"Copié ✓",howT1:"Collez ou saisissez votre entrée dans le champ Entrée — ou touchez « Charger l’exemple » pour partir de l’exemple intégré.",howT2:"Appuyez sur « Exécuter » (ou Ctrl+Entrée). Tout s’exécute localement dans votre navigateur.",howT3:"Lisez le résultat dans le champ Sortie.",howT4:"Touchez « Copier la sortie » pour le copier, ou « Télécharger la sortie » pour l’enregistrer comme fichier texte.",howW1:"Utilisez les contrôles du panneau ci-dessus : cet outil est interactif et en direct, il n’y a pas d’étape Exécuter.",howW2:"Tout ce qu’il produit (un fichier, un aperçu, un minuteur) se met à jour là, dans le panneau.",howW3:"Quand l’outil propose un téléchargement, le bouton apparaît dans le panneau ou dans la barre verte de téléchargement en dessous.",howI1:"Choisissez une image avec le sélecteur ci-dessus, ou glissez-déposez-la sur ce panneau.",howI2:"Réglez les options affichées par l’outil (largeur max, qualité).",howI3:"Appuyez sur le bouton Exécuter : l’image est traitée sur votre appareil, jamais téléversée.",howI4:"Le résultat apparaît dans le panneau avec son propre bouton « Télécharger » : touchez-le pour enregistrer.",howF1:"Choisissez le(s) fichier(s) avec le sélecteur ci-dessus, ou glissez-déposez-les sur ce panneau.",howF1multi:" Cet outil accepte plusieurs fichiers.",howF2:"Réglez les options affichées par l’outil : elles apparaissent sous le sélecteur.",howF3:"Appuyez sur le bouton Exécuter. Le traitement se fait sur votre appareil ; rien n’est téléversé.",howF4:"Quand c’est terminé, touchez le bouton « ⬇ Télécharger… » dans la barre verte sous le panneau pour enregistrer votre fichier.",howInText:"Texte saisi ou collé dans le champ Entrée.",howInTextSample:" Cet outil s’ouvre avec un exemple déjà chargé et exécuté.",howOutText:"Texte dans le champ Sortie : copiez-le ou téléchargez-le comme fichier .txt.",howInWidget:"Ce que le panneau demande : du texte, des fichiers, ou simplement les contrôles à l’écran.",howOutWidget:"Un résultat en direct dans le panneau : un aperçu, un minuteur ou un fichier téléchargeable.",howInImage:"Un fichier image de votre appareil (PNG, JPG, WebP et les autres formats que votre navigateur peut ouvrir).",howOutImage:"Une image traitée, prévisualisée dans le panneau, enregistrée avec le bouton Télécharger sous l’aperçu.",howInFile:"Fichier(s) de votre appareil",howAccepts:" — accepte : ",howAnyType:" — tout type de fichier",howOutPdf:"Un nouveau fichier PDF, livré par le bouton de téléchargement dans la barre verte sous le panneau.",howOutFile:"Un fichier traité, livré par le bouton de téléchargement dans la barre verte sous le panneau ; certains outils affichent aussi un rapport dans la zone de résultat.",howExSample:"Exemple — l’exemple avec lequel cet outil travaille",howBuilt:"Comment c’est construit",howCode:"Le code que cet outil exécute",howSampleIn:"— Entrée d’exemple —",howOutputMark:"— Sortie —",howNoInput:"(aucune entrée nécessaire : cet outil fonctionne avec ses seules options)",howNoSample:"(collez votre propre entrée : cet outil n’a pas d’exemple intégré)",howPressRun:"(appuyez sur Exécuter : le résultat apparaît ici et dans le champ Sortie)",chooseImageL:"Choisissez une image — ou glissez-déposez-la sur ce panneau",chooseFilesL:"Choisissez un/des fichier(s) — ou glissez-déposez-les sur ce panneau",maxWidthL:"Largeur max (px)",qualityL:"Qualité JPEG",dlReady:"Votre fichier est prêt : touchez pour télécharger :",libTitle:"Votre bibliothèque",libDesc:"Les outils ouverts récemment et ceux que vous avez marqués — mémorisés dans ce navigateur, sur cet appareil. Sur un appareil partagé, effacez-les dans les Réglages avant de le rendre.",recentH:"Récents",favH:"Favoris",libEmptyRecent:"Rien pour l’instant — les outils que vous ouvrez apparaîtront ici.",libEmptyFav:"Rien d’épinglé pour l’instant — touchez l’étoile d’un outil pour le garder ici.",wbHeadSub:"{n} outils — choisissez-en un et exécutez-le ici",dirHeadSub:"{n} outils du stack data — chacun s’ouvre en interne",settingsDesc:"Enregistrés dans ce navigateur, sur cet appareil — ils survivent à un rechargement. Sur un appareil partagé, toute personne utilisant ce profil de navigateur peut les voir ; Effacer les données, ci-dessous, tout supprime.",setThemeH:"Thème",setThemeSub:"Crème est l’aspect classique de Stackpile ; Sombre repose les yeux la nuit.",themeCream:"Crème",themeDark:"Sombre",setDefCatH:"Catégorie par défaut",setDefCatSub:"Ouvre l’atelier sur le premier outil de cette catégorie.",defCatOpt:"Par défaut (Formateur JSON)",setImgQH:"Qualité de téléchargement des images",setImgQSub:"Qualité JPEG par défaut utilisée par les outils d’image.",imgQ60:"60 % — fichiers les plus petits",imgQ80:"80 % — équilibré",imgQ92:"92 % — meilleure qualité",setAiH:"Modèles d’IA sur l’appareil",setAiSub:"Les outils d’IA téléchargent leur modèle à la première exécution. Auto laisse un outil commencer à télécharger dès qu’il s’ouvre avec son exemple ; À l’exécution attend que vous appuyiez sur Exécuter.",aiAutoL:"Auto",aiManualL:"À l’exécution seulement",setFavH:"Favoris",setFavSub:"Efface tous les outils épinglés comme favoris.",setRecentH:"Récents",setRecentSub:"Efface la liste des outils ouverts récemment.",clearFavBtn:"Effacer les favoris",clearRecentBtn:"Effacer les récents",footerText:"Tout sur cette page fonctionne dans votre navigateur : les outils de l’atelier et le générateur interne de chaque outil de l’annuaire. Les liens vers les sites officiels ne sont conservés que comme lien secondaire pour la documentation et l’inscription. Les prix des crédits Snowflake varient selon l’édition et la région : la calculatrice utilise le prix par crédit que vous saisissez.",priceAny:"Tout tarif",priceOpen:"Open source",priceFree:"Offre gratuite",pricePaid:"Payant",priceFreemium:"Freemium",allCats:"Toutes les catégories",dirEmptyT:"Aucun outil de l’annuaire ne correspond — essayez une autre recherche ou catégorie.",useInHouse:"Utiliser en interne →",bestFor:"Idéal pour :",noMatch:"Aucun outil ne correspond.",catPrefix:"Catégorie : ",chooseFirst:"Choisissez d’abord un fichier.",chooseImageFirst:"Choisissez d’abord une image.",selectedMsg:"Sélectionné : {names} — appuyez maintenant sur Exécuter.",doneMsg:"Terminé.",copiedMsg:"Sortie copiée.",nothingCopy:"Rien à copier pour l’instant — exécutez d’abord l’outil.",nothingDl:"Rien à télécharger pour l’instant — exécutez d’abord l’outil.",sampleNone:"Cet outil n’a pas d’exemple : collez votre propre entrée ci-dessus, ou appuyez sur Exécuter s’il fonctionne avec ses seules options.",aiSampleNote:"Exemple chargé. Les téléchargements de modèles sont réglés sur « À l’exécution seulement » dans les Réglages : appuyez sur Exécuter quand vous êtes prêt à télécharger le modèle de cet outil.",dzDrag:"Glissez-déposez le(s) fichier(s) ici, ou",dzBrowse:"Parcourir",dzPaste:"Coller",dzClear:"Effacer",dzDone:"Terminé — votre résultat est prêt ci-dessous.",dzWorking:"Traitement…",pressCtrlV:"Appuyez sur Ctrl+V pour coller",langLabel:"Langue",langNote:"Les titres, boutons et catégories passent dans la langue choisie, et votre choix est mémorisé dans ce navigateur. Les noms et descriptions des outils restent en anglais pour l’instant, et les résultats restent tels quels. Pour traduire du texte, utilisez les outils de langue :",langModalTitle:"Choisissez votre langue",langSearchPh:"Rechercher des langues…",langModalNote:"Les titres, boutons et catégories passent dans la langue choisie, et votre choix est mémorisé dans ce navigateur. Les noms et descriptions des outils restent en anglais pour l’instant. Les résultats restent tels quels.",imgCompress:"Compresser l’image",imgBase64:"Convertir en Base64",imgConvert:"Convertir l’image",imgResize:"Redimensionner l’image",imgGrayscale:"Convertir en niveaux de gris",imgRotate:"Pivoter de 90°",imgFlip:"Retourner horizontalement",imgPalette:"Extraire la palette",imgWebp:"Convertir en WebP",imgCropSq:"Recadrer en carré",imgInvert:"Inverser les couleurs",imgMeme:"Créer un mème",imgApply:"Appliquer les modifications",imgFrameShot:"Encadrer la capture",imgSocial:"Créer une image sociale",imgFrameDevice:"Encadrer dans un appareil",imgRedact:"Masquer la région"},
de:{tagline:"Data-Stack-Tools",pageTitle:"Stackpile",navHome:"Start",navAll:"Alle Tools",navDir:"Verzeichnis",navRes:"Recherche",navSettings:"Einstellungen",searchPh:"Im Stapel suchen…",heroH:"Arbeiten Sie mit Dateien und Daten, <span class=\"hl\">ohne sie hochzuladen.</span>",universalDrop:"Universelles Ablegen",dropTitle:"Beliebiges ablegen",dropSub:"Wir finden heraus, was es ist.",chooseFile:"Datei wählen",pasteBtn:"Einfügen",localNote:"Nichts verlässt dieses Gerät",quickActions:"Schnellaktionen",mostUsed:"Am häufigsten genutzt",commonTasks:"Häufige Aufgaben",categories:"Kategorien",toolsCount:"{n} Tools",allToolsN:"Alle {n} Tools →",featured:"Empfohlen",popular:"Beliebt",filterPh:"Tools in dieser Kategorie filtern…",sortRecommended:"Empfohlen",sortPopular:"Beliebt",sortRecent:"Zuletzt verwendet",sortAZ:"A–Z",privacyH:"Privat von Grund auf",privacy1:"Nichts wird hochgeladen — jedes Tool läuft auf diesem Gerät, in diesem Tab.",privacy2:"Kein Konto, und Ihre Dateien und Texte werden nie verfolgt oder protokolliert.",privacy3:"Favoriten, Verlauf und Einstellungen werden nur in diesem Browser gemerkt — nichts wird irgendwohin gesendet, und Daten löschen in den Einstellungen entfernt sie.",faqH:"Fragen",faq1q:"Ist Stackpile wirklich kostenlos?",faq1a:"Ja. Jedes Tool läuft in Ihrem Browser, also gibt es keine Serverrechnung, die wir weitergeben müssten — kein Konto, kein Wasserzeichen, keine Dateilimits.",faq2q:"Wohin gehen meine Dateien?",faq2a:"Nirgendwohin. Dateien werden auf Ihrem Gerät verarbeitet und nie hochgeladen. Nur kleine Vorlieben (Favoriten, Verlauf, Einstellungen, Sprache) werden in diesem Browser gemerkt, und Daten löschen in den Einstellungen entfernt sie.",faq3q:"Warum laden manche KI-Tools zuerst ein Modell herunter?",faq3a:"Die KI-Tools führen offene Modelle auf Ihrem Gerät aus. Der erste Lauf lädt das Modell herunter — seine Größe steht am Tool — und danach arbeitet es im Tab, auch offline.",faq4q:"Kann ich Stackpile offline nutzen?",faq4a:"Sobald die Seite geladen ist, arbeiten die meisten Tools ohne Verbindung weiter, weil alles lokal läuft. KI-Tools brauchen vorher zusätzlich ihren einmaligen Modell-Download.",faq5q:"Welche Tools sind nur teilweise umgesetzt?",faq5a:"Einige sagen „Teilweise“ direkt am Tool — die Video-Konvertierung kodiert in Echtzeit neu, und PDF → PPTX behält den Text, nicht das Layout. Die Recherche-Ansicht listet genau, was geliefert ist und was nicht.",footFav:"Favoriten",footRecent:"Zuletzt",back:"← Zurück",inputL:"Eingabe",outputL:"Ausgabe",runBtn:"Ausführen",runningL:"Läuft…",loadSample:"Beispiel laden",clearBtn:"Leeren",copyOutput:"Ausgabe kopieren",downloadOutput:"Ausgabe herunterladen",howToUse:"So geht’s",howInput:"Eingabe",howOutput:"Ausgabe",howCopy:"Kopieren",howCopied:"Kopiert ✓",howT1:"Fügen Sie Ihre Eingabe in das Eingabefeld ein oder tippen Sie sie — oder tippen Sie auf „Beispiel laden“, um mit dem eingebauten Beispiel zu starten.",howT2:"Drücken Sie „Ausführen“ (oder Strg+Eingabe). Alles läuft lokal in Ihrem Browser.",howT3:"Lesen Sie das Ergebnis im Ausgabefeld.",howT4:"Tippen Sie auf „Ausgabe kopieren“, um es zu kopieren, oder auf „Ausgabe herunterladen“, um es als Textdatei zu speichern.",howW1:"Nutzen Sie die Steuerelemente im Panel oben — dieses Tool ist live und interaktiv, es gibt keinen Ausführen-Schritt.",howW2:"Alles, was es erzeugt (eine Datei, eine Vorschau, ein Timer), aktualisiert sich genau dort im Panel.",howW3:"Wo das Tool einen Download anbietet, erscheint der Button im Panel oder in der grünen Download-Leiste darunter.",howI1:"Wählen Sie ein Bild mit der Auswahl oben, oder ziehen Sie es per Drag & Drop auf dieses Panel.",howI2:"Stellen Sie die Optionen ein, die das Tool zeigt (max. Breite, Qualität).",howI3:"Drücken Sie den Ausführen-Button — das Bild wird auf Ihrem Gerät verarbeitet, nie hochgeladen.",howI4:"Das Ergebnis erscheint im Panel mit eigenem „Herunterladen“-Button — tippen Sie darauf zum Speichern.",howF1:"Wählen Sie die Datei(en) mit der Auswahl oben, oder ziehen Sie sie per Drag & Drop auf dieses Panel.",howF1multi:" Dieses Tool akzeptiert mehrere Dateien.",howF2:"Stellen Sie alle Optionen ein, die das Tool zeigt — sie erscheinen unter der Auswahl.",howF3:"Drücken Sie den Ausführen-Button. Die Verarbeitung geschieht auf Ihrem Gerät; nichts wird hochgeladen.",howF4:"Wenn es fertig ist, tippen Sie auf den Button „⬇ Herunterladen …“ in der grünen Leiste unter dem Panel, um Ihre Datei zu speichern.",howInText:"Text, der in das Eingabefeld getippt oder eingefügt wurde.",howInTextSample:" Dieses Tool öffnet sich mit einem bereits geladenen und ausgeführten Beispiel.",howOutText:"Text im Ausgabefeld — kopieren Sie ihn oder laden Sie ihn als .txt-Datei herunter.",howInWidget:"Was auch immer das Panel verlangt — Text, Dateien oder nur die Steuerelemente auf dem Bildschirm.",howOutWidget:"Ein Live-Ergebnis im Panel — eine Vorschau, ein Timer oder eine herunterladbare Datei.",howInImage:"Eine Bilddatei von Ihrem Gerät (PNG, JPG, WebP und die anderen Formate, die Ihr Browser öffnen kann).",howOutImage:"Ein verarbeitetes Bild, im Panel in der Vorschau, gespeichert mit dem Herunterladen-Button unter der Vorschau.",howInFile:"Datei(en) von Ihrem Gerät",howAccepts:" — akzeptiert: ",howAnyType:" — jeder Dateityp",howOutPdf:"Eine neue PDF-Datei, geliefert über den Download-Button in der grünen Leiste unter dem Panel.",howOutFile:"Eine verarbeitete Datei, geliefert über den Download-Button in der grünen Leiste unter dem Panel; manche Tools zeigen zusätzlich einen Bericht im Ergebnisbereich.",howExSample:"Beispiel — das Beispiel, mit dem dieses Tool arbeitet",howBuilt:"So ist es gebaut",howCode:"Der Code, den dieses Tool ausführt",howSampleIn:"— Beispiel-Eingabe —",howOutputMark:"— Ausgabe —",howNoInput:"(keine Eingabe nötig — dieses Tool arbeitet nur mit seinen Optionen)",howNoSample:"(fügen Sie Ihre eigene Eingabe ein — dieses Tool hat kein eingebautes Beispiel)",howPressRun:"(drücken Sie Ausführen — das Ergebnis erscheint hier und im Ausgabefeld)",chooseImageL:"Wählen Sie ein Bild — oder ziehen Sie es per Drag & Drop auf dieses Panel",chooseFilesL:"Wählen Sie Datei(en) — oder ziehen Sie sie per Drag & Drop auf dieses Panel",maxWidthL:"Max. Breite (px)",qualityL:"JPEG-Qualität",dlReady:"Ihre Datei ist bereit — zum Herunterladen tippen:",libTitle:"Ihre Bibliothek",libDesc:"Zuletzt geöffnete und markierte Tools — in diesem Browser auf diesem Gerät gemerkt. Auf einem gemeinsam genutzten Gerät vor der Weitergabe in den Einstellungen löschen.",recentH:"Zuletzt",favH:"Favoriten",libEmptyRecent:"Noch nichts — geöffnete Tools erscheinen hier.",libEmptyFav:"Noch nichts angeheftet — tippen Sie auf den Stern eines Tools, um es hier zu behalten.",wbHeadSub:"{n} Tools — wählen Sie eines und führen Sie es hier aus",dirHeadSub:"{n} Data-Stack-Tools — jedes öffnet sich im Haus",settingsDesc:"In diesem Browser auf diesem Gerät gespeichert — sie überleben ein Neuladen. Auf einem gemeinsam genutzten Gerät kann sie sehen, wer dieses Browserprofil nutzt; Daten löschen unten entfernt alles.",setThemeH:"Design",setThemeSub:"Creme ist der klassische Stackpile-Look; Dunkel schont nachts die Augen.",themeCream:"Creme",themeDark:"Dunkel",setDefCatH:"Standardkategorie",setDefCatSub:"Öffnet die Werkbank beim ersten Tool dieser Kategorie.",defCatOpt:"Werkbank-Standard (JSON-Formatierer)",setImgQH:"Bild-Downloadqualität",setImgQSub:"Standard-JPEG-Qualität der Bild-Tools.",imgQ60:"60 % — kleinste Dateien",imgQ80:"80 % — ausgewogen",imgQ92:"92 % — beste Qualität",setAiH:"KI-Modelle auf dem Gerät",setAiSub:"KI-Tools laden ihr Modell beim ersten Lauf herunter. Auto lässt ein Tool sofort beim Öffnen mit seinem Beispiel laden; Bei Ausführen wartet, bis Sie Ausführen drücken.",aiAutoL:"Auto",aiManualL:"Nur bei Ausführen",setFavH:"Favoriten",setFavSub:"Löscht jedes als Favorit angeheftete Tool.",setRecentH:"Zuletzt",setRecentSub:"Löscht die Liste der zuletzt geöffneten Tools.",clearFavBtn:"Favoriten löschen",clearRecentBtn:"Verlauf löschen",footerText:"Alles auf dieser Seite läuft in Ihrem Browser — die Werkbank-Tools und der interne Starter-Generator jedes Verzeichnis-Tools. Links zu offiziellen Seiten bleiben nur als kleiner Zweitlink für Doku und Registrierung. Snowflake-Creditpreise variieren nach Edition und Region — der Rechner nutzt den von Ihnen eingegebenen Preis pro Credit.",priceAny:"Jeder Preis",priceOpen:"Open Source",priceFree:"Kostenlose Stufe",pricePaid:"Kostenpflichtig",priceFreemium:"Freemium",allCats:"Alle Kategorien",dirEmptyT:"Keine Verzeichnis-Tools passen — versuchen Sie eine andere Suche oder Kategorie.",useInHouse:"Im Haus nutzen →",bestFor:"Am besten für:",noMatch:"Kein Tool passt.",catPrefix:"Kategorie: ",chooseFirst:"Wählen Sie zuerst eine Datei.",chooseImageFirst:"Wählen Sie zuerst ein Bild.",selectedMsg:"Ausgewählt: {names} — drücken Sie jetzt Ausführen.",doneMsg:"Fertig.",copiedMsg:"Ausgabe kopiert.",nothingCopy:"Noch nichts zu kopieren — führen Sie das Tool zuerst aus.",nothingDl:"Noch nichts herunterzuladen — führen Sie das Tool zuerst aus.",sampleNone:"Dieses Tool hat kein Beispiel — fügen Sie oben Ihre eigene Eingabe ein, oder drücken Sie Ausführen, wenn es nur mit den Optionen arbeitet.",aiSampleNote:"Beispiel geladen. Modell-Downloads stehen in den Einstellungen auf „Nur bei Ausführen“ — drücken Sie Ausführen, wenn Sie bereit sind, das Modell dieses Tools herunterzuladen.",dzDrag:"Datei(en) hierher ziehen & ablegen, oder",dzBrowse:"Durchsuchen",dzPaste:"Einfügen",dzClear:"Leeren",dzDone:"Fertig — Ihr Ergebnis ist unten bereit.",dzWorking:"Arbeite…",pressCtrlV:"Drücken Sie Strg+V zum Einfügen",langLabel:"Sprache",langNote:"Überschriften, Buttons und Kategorien wechseln in die gewählte Sprache, und Ihre Wahl wird in diesem Browser gemerkt. Tool-Namen und -Beschreibungen bleiben vorerst auf Englisch, und Ergebnisse bleiben, wie sie sind. Zum Übersetzen von Text selbst nutzen Sie die Sprach-Tools:",langModalTitle:"Wählen Sie Ihre Sprache",langSearchPh:"Sprachen suchen…",langModalNote:"Überschriften, Buttons und Kategorien wechseln in die gewählte Sprache, und Ihre Wahl wird in diesem Browser gemerkt. Tool-Namen und -Beschreibungen bleiben vorerst auf Englisch. Ergebnisse bleiben, wie sie sind.",imgCompress:"Bild komprimieren",imgBase64:"In Base64 umwandeln",imgConvert:"Bild konvertieren",imgResize:"Bild skalieren",imgGrayscale:"In Graustufen umwandeln",imgRotate:"Um 90° drehen",imgFlip:"Horizontal spiegeln",imgPalette:"Palette extrahieren",imgWebp:"In WebP umwandeln",imgCropSq:"Auf Quadrat zuschneiden",imgInvert:"Farben umkehren",imgMeme:"Meme erstellen",imgApply:"Bearbeitungen anwenden",imgFrameShot:"Screenshot rahmen",imgSocial:"Social-Bild erstellen",imgFrameDevice:"In Gerät rahmen",imgRedact:"Bereich schwärzen"},
hi:{tagline:"डेटा-स्टैक टूलकिट",pageTitle:"Stackpile",navHome:"होम",navAll:"सभी टूल",navDir:"निर्देशिका",navRes:"शोध",navSettings:"सेटिंग्स",searchPh:"ढेर में खोजें…",heroH:"फ़ाइलों और डेटा पर काम करें, <span class=\"hl\">बिना अपलोड किए।</span>",universalDrop:"यूनिवर्सल ड्रॉप",dropTitle:"कुछ भी डालें",dropSub:"हम पता लगा लेंगे कि यह क्या है।",chooseFile:"फ़ाइल चुनें",pasteBtn:"चिपकाएँ",localNote:"कुछ भी इस डिवाइस से बाहर नहीं जाता",quickActions:"त्वरित कार्रवाइयाँ",mostUsed:"सबसे अधिक उपयोग किए गए",commonTasks:"आम कार्य",categories:"श्रेणियाँ",toolsCount:"{n} टूल",allToolsN:"सभी {n} टूल →",featured:"विशेष",popular:"लोकप्रिय",filterPh:"इस श्रेणी के टूल छाँटें…",sortRecommended:"अनुशंसित",sortPopular:"लोकप्रिय",sortRecent:"हाल में उपयोग किए गए",sortAZ:"A–Z",privacyH:"डिज़ाइन से निजी",privacy1:"कुछ भी अपलोड नहीं होता — हर टूल इस डिवाइस पर, इसी टैब में चलता है।",privacy2:"कोई खाता नहीं, और आपकी फ़ाइलें व पाठ कभी ट्रैक या लॉग नहीं होते।",privacy3:"पसंदीदा, हाल के टूल और सेटिंग्स केवल इस ब्राउज़र में याद रखे जाते हैं — कुछ भी कहीं नहीं भेजा जाता, और Settings में Clear data इन्हें मिटा देता है।",faqH:"प्रश्न",faq1q:"क्या Stackpile सच में मुफ़्त है?",faq1a:"हाँ। हर टूल आपके ब्राउज़र में चलता है, इसलिए कोई सर्वर बिल आप पर डालने को नहीं है — कोई खाता नहीं, कोई वॉटरमार्क नहीं, प्रति-फ़ाइल कोई सीमा नहीं।",faq2q:"मेरी फ़ाइलें कहाँ जाती हैं?",faq2a:"कहीं नहीं। फ़ाइलें आपके डिवाइस पर संसाधित होती हैं और कभी अपलोड नहीं होतीं। केवल छोटी पसंदें (पसंदीदा, हाल के टूल, सेटिंग्स, भाषा) इस ब्राउज़र में याद रखी जाती हैं, और Settings में Clear data इन्हें मिटा देता है।",faq3q:"कुछ AI टूल पहले मॉडल क्यों डाउनलोड करते हैं?",faq3a:"AI टूल आपके डिवाइस पर खुले मॉडल चलाते हैं। पहला चलन मॉडल डाउनलोड करता है — उसका आकार टूल पर लिखा होता है — और उसके बाद वह टैब में, ऑफ़लाइन भी, काम करता है।",faq4q:"क्या मैं Stackpile ऑफ़लाइन उपयोग कर सकता हूँ?",faq4a:"पेज लोड हो जाने के बाद अधिकांश टूल बिना कनेक्शन के काम करते रहते हैं, क्योंकि सब कुछ स्थानीय रूप से चलता है। AI टूल को पहले अपना एकबारगी मॉडल डाउनलोड भी चाहिए।",faq5q:"कौन से टूल आंशिक हैं?",faq5a:"कुछ टूल पर ही «आंशिक» लिखा होता है — वीडियो रूपांतरण वास्तविक समय में फिर से एन्कोड करता है, और PDF से PPTX पाठ रखता है, लेआउट नहीं। शोध दृश्य ठीक-ठीक सूचीबद्ध करता है कि क्या शामिल है और क्या नहीं।",footFav:"पसंदीदा",footRecent:"हाल के",back:"← वापस",inputL:"इनपुट",outputL:"आउटपुट",runBtn:"चलाएँ",runningL:"चल रहा है…",loadSample:"नमूना लोड करें",clearBtn:"साफ़ करें",copyOutput:"आउटपुट कॉपी करें",downloadOutput:"आउटपुट डाउनलोड करें",howToUse:"कैसे उपयोग करें",howInput:"इनपुट",howOutput:"आउटपुट",howCopy:"कॉपी",howCopied:"कॉपी हो गया ✓",howT1:"अपना इनपुट इनपुट बॉक्स में चिपकाएँ या लिखें — या अंतर्निहित उदाहरण से शुरू करने के लिए «नमूना लोड करें» छुएँ।",howT2:"«चलाएँ» दबाएँ (या Ctrl+Enter)। सब कुछ आपके ब्राउज़र में स्थानीय रूप से चलता है।",howT3:"परिणाम आउटपुट बॉक्स में पढ़ें।",howT4:"इसे कॉपी करने के लिए «आउटपुट कॉपी करें» छुएँ, या पाठ फ़ाइल के रूप में सहेजने के लिए «आउटपुट डाउनलोड करें»।",howW1:"ऊपर के पैनल में नियंत्रण उपयोग करें — यह टूल लाइव और इंटरैक्टिव है, कोई चलाएँ चरण नहीं है।",howW2:"यह जो कुछ भी बनाता है (फ़ाइल, पूर्वावलोकन, टाइमर) वहीं पैनल में अद्यतन होता है।",howW3:"जहाँ टूल डाउनलोड देता है, बटन पैनल में या उसके नीचे हरी डाउनलोड पट्टी में दिखाई देता है।",howI1:"ऊपर के चुनने वाले से छवि चुनें, या उसे इस पैनल पर खींचकर छोड़ें।",howI2:"टूल जो विकल्प दिखाता है वे सेट करें (अधिकतम चौड़ाई, गुणवत्ता)।",howI3:"चलाएँ बटन दबाएँ — छवि आपके डिवाइस पर संसाधित होती है, कभी अपलोड नहीं होती।",howI4:"परिणाम पैनल में अपने «डाउनलोड» बटन के साथ दिखाई देता है — सहेजने के लिए उसे छुएँ।",howF1:"ऊपर के चुनने वाले से फ़ाइल(ें) चुनें, या उन्हें इस पैनल पर खींचकर छोड़ें।",howF1multi:" यह टूल कई फ़ाइलें स्वीकार करता है।",howF2:"टूल जो विकल्प दिखाता है वे सेट करें — वे चुनने वाले के नीचे दिखाई देते हैं।",howF3:"चलाएँ बटन दबाएँ। प्रसंस्करण आपके डिवाइस पर होता है; कुछ भी अपलोड नहीं होता।",howF4:"जब समाप्त हो जाए, अपनी फ़ाइल सहेजने के लिए पैनल के नीचे हरी पट्टी में «⬇ डाउनलोड…» बटन छुएँ।",howInText:"इनपुट बॉक्स में लिखा या चिपकाया गया पाठ।",howInTextSample:" यह टूल नमूना पहले से लोड और चलाकर खुलता है।",howOutText:"आउटपुट बॉक्स में पाठ — इसे कॉपी करें, या .txt फ़ाइल के रूप में डाउनलोड करें।",howInWidget:"पैनल जो भी माँगे — पाठ, फ़ाइलें, या बस स्क्रीन पर नियंत्रण।",howOutWidget:"पैनल में लाइव परिणाम — पूर्वावलोकन, टाइमर, या डाउनलोड योग्य फ़ाइल।",howInImage:"आपके डिवाइस से एक छवि फ़ाइल (PNG, JPG, WebP और अन्य प्रारूप जो आपका ब्राउज़र खोल सकता है)।",howOutImage:"संसाधित छवि, पैनल में पूर्वावलोकन के साथ, पूर्वावलोकन के नीचे डाउनलोड बटन से सहेजी गई।",howInFile:"आपके डिवाइस से फ़ाइल(ें)",howAccepts:" — स्वीकार करता है: ",howAnyType:" — कोई भी फ़ाइल प्रकार",howOutPdf:"एक नई PDF फ़ाइल, पैनल के नीचे हरी पट्टी में टैप-कर-डाउनलोड बटन द्वारा दी गई।",howOutFile:"एक संसाधित फ़ाइल, पैनल के नीचे हरी पट्टी में टैप-कर-डाउनलोड बटन द्वारा दी गई; कुछ टूल परिणाम क्षेत्र में रिपोर्ट भी दिखाते हैं।",howExSample:"उदाहरण — वह नमूना जिसके साथ यह टूल काम करता है",howBuilt:"यह कैसे बना है",howCode:"यह टूल जो कोड चलाता है",howSampleIn:"— नमूना इनपुट —",howOutputMark:"— आउटपुट —",howNoInput:"(इनपुट की आवश्यकता नहीं — यह टूल केवल अपने विकल्पों से काम करता है)",howNoSample:"(अपना इनपुट चिपकाएँ — इस टूल में अंतर्निहित नमूना नहीं है)",howPressRun:"(चलाएँ दबाएँ — परिणाम यहाँ और आउटपुट बॉक्स में दिखाई देता है)",chooseImageL:"एक छवि चुनें — या उसे इस पैनल पर खींचकर छोड़ें",chooseFilesL:"फ़ाइल(ें) चुनें — या उन्हें इस पैनल पर खींचकर छोड़ें",maxWidthL:"अधिकतम चौड़ाई (px)",qualityL:"JPEG गुणवत्ता",dlReady:"आपकी फ़ाइल तैयार है — डाउनलोड करने के लिए छुएँ:",libTitle:"आपकी लाइब्रेरी",libDesc:"हाल में खोले गए टूल और आपके स्टार किए गए टूल — इस ब्राउज़र में, इसी डिवाइस पर याद रखे जाते हैं। साझा डिवाइस पर, सौंपने से पहले Settings में इन्हें साफ़ करें।",recentH:"हाल के",favH:"पसंदीदा",libEmptyRecent:"अभी कुछ नहीं — आपके खोले गए टूल यहाँ दिखाई देंगे।",libEmptyFav:"अभी कुछ पिन नहीं — किसी टूल को यहाँ रखने के लिए उसके तारे को छुएँ।",wbHeadSub:"{n} टूल — एक चुनें और यहाँ चलाएँ",dirHeadSub:"{n} डेटा-स्टैक टूल — हर एक घर में ही खुलता है",settingsDesc:"इस ब्राउज़र में, इसी डिवाइस पर सहेजी जाती हैं — रीलोड के बाद भी बनी रहती हैं। साझा डिवाइस पर इस ब्राउज़र प्रोफ़ाइल का उपयोग करने वाला कोई भी इन्हें देख सकता है; नीचे Clear data सब कुछ हटा देता है।",setThemeH:"थीम",setThemeSub:"क्रीम Stackpile का क्लासिक रूप है; डार्क रात में आँखों को आराम देता है।",themeCream:"क्रीम",themeDark:"डार्क",setDefCatH:"डिफ़ॉल्ट श्रेणी",setDefCatSub:"कार्यक्षेत्र को इस श्रेणी के पहले टूल पर खोलें।",defCatOpt:"कार्यक्षेत्र डिफ़ॉल्ट (JSON फ़ॉर्मेटर)",setImgQH:"छवि डाउनलोड गुणवत्ता",setImgQSub:"छवि टूल द्वारा उपयोग की जाने वाली डिफ़ॉल्ट JPEG गुणवत्ता।",imgQ60:"60% — सबसे छोटी फ़ाइलें",imgQ80:"80% — संतुलित",imgQ92:"92% — सर्वोत्तम गुणवत्ता",setAiH:"डिवाइस पर AI मॉडल",setAiSub:"AI टूल पहली बार चलने पर अपना मॉडल डाउनलोड करते हैं। ऑटो टूल को नमूने के साथ खुलते ही डाउनलोड शुरू करने देता है; चलाने पर केवल चलाएँ दबाने तक प्रतीक्षा करता है।",aiAutoL:"ऑटो",aiManualL:"केवल चलाने पर",setFavH:"पसंदीदा",setFavSub:"पसंदीदा के रूप में पिन किया हर टूल साफ़ करें।",setRecentH:"हाल के",setRecentSub:"हाल में खोले गए टूल की सूची साफ़ करें।",clearFavBtn:"पसंदीदा साफ़ करें",clearRecentBtn:"हाल के साफ़ करें",footerText:"इस पेज पर सब कुछ आपके ब्राउज़र में चलता है — कार्यक्षेत्र टूल और हर निर्देशिका टूल का आंतरिक स्टार्टर जनरेटर। आधिकारिक-साइट लिंक केवल दस्तावेज़ों और साइन-अप के लिए छोटे द्वितीयक लिंक के रूप में रखे गए हैं। Snowflake क्रेडिट कीमतें संस्करण और क्षेत्र के अनुसार बदलती हैं — कैलकुलेटर आपके द्वारा दर्ज प्रति-क्रेडिट मूल्य का उपयोग करता है।",priceAny:"कोई भी मूल्य निर्धारण",priceOpen:"खुला स्रोत",priceFree:"मुफ़्त स्तर",pricePaid:"भुगतान किया",priceFreemium:"फ्रीमियम",allCats:"सभी श्रेणियाँ",dirEmptyT:"कोई निर्देशिका टूल मेल नहीं खाता — दूसरी खोज या श्रेणी आज़माएँ।",useInHouse:"घर में उपयोग करें →",bestFor:"सर्वोत्तम:",noMatch:"कोई टूल मेल नहीं खाता।",catPrefix:"श्रेणी: ",chooseFirst:"पहले एक फ़ाइल चुनें।",chooseImageFirst:"पहले एक छवि चुनें।",selectedMsg:"चुना गया: {names} — अब चलाएँ दबाएँ।",doneMsg:"हो गया।",copiedMsg:"आउटपुट कॉपी हो गया।",nothingCopy:"अभी कॉपी करने को कुछ नहीं — पहले टूल चलाएँ।",nothingDl:"अभी डाउनलोड करने को कुछ नहीं — पहले टूल चलाएँ।",sampleNone:"इस टूल में नमूना नहीं है — ऊपर अपना इनपुट चिपकाएँ, या यदि यह केवल विकल्पों से काम करता है तो बस चलाएँ दबाएँ।",aiSampleNote:"नमूना लोड हो गया। मॉडल डाउनलोड सेटिंग्स में «केवल चलाने पर» पर सेट है — जब आप इस टूल का मॉडल डाउनलोड करने को तैयार हों तो चलाएँ दबाएँ।",dzDrag:"फ़ाइल(ें) यहाँ खींचकर छोड़ें, या",dzBrowse:"ब्राउज़ करें",dzPaste:"चिपकाएँ",dzClear:"साफ़ करें",dzDone:"हो गया — आपका परिणाम नीचे तैयार है।",dzWorking:"काम चल रहा है…",pressCtrlV:"चिपकाने के लिए Ctrl+V दबाएँ",langLabel:"भाषा",langNote:"शीर्षक, बटन और श्रेणियाँ आपकी चुनी भाषा में बदल जाते हैं, और आपकी पसंद इस ब्राउज़र में याद रखी जाती है। टूल के नाम और विवरण अभी अंग्रेज़ी में ही रहते हैं, और टूल के परिणाम वैसे ही रहते हैं। पाठ का अनुवाद करने के लिए भाषा टूल का उपयोग करें:",langModalTitle:"अपनी भाषा चुनें",langSearchPh:"भाषाएँ खोजें…",langModalNote:"शीर्षक, बटन और श्रेणियाँ आपकी चुनी भाषा में बदल जाते हैं, और आपकी पसंद इस ब्राउज़र में याद रखी जाती है। टूल के नाम और विवरण अभी अंग्रेज़ी में ही रहते हैं। टूल परिणाम वैसे ही रहते हैं।",imgCompress:"छवि संपीड़ित करें",imgBase64:"Base64 में बदलें",imgConvert:"छवि बदलें",imgResize:"छवि का आकार बदलें",imgGrayscale:"ग्रेस्केल में बदलें",imgRotate:"90° घुमाएँ",imgFlip:"क्षैतिज पलटें",imgPalette:"पैलेट निकालें",imgWebp:"WebP में बदलें",imgCropSq:"वर्ग में काटें",imgInvert:"रंग उलटें",imgMeme:"मीम बनाएँ",imgApply:"संपादन लागू करें",imgFrameShot:"स्क्रीनशॉट फ्रेम करें",imgSocial:"सामाजिक छवि बनाएँ",imgFrameDevice:"डिवाइस में फ्रेम करें",imgRedact:"क्षेत्र छिपाएँ"},
te:{tagline:"డేటా-స్టాక్ టూల్‌కిట్",pageTitle:"Stackpile",navHome:"హోమ్",navAll:"అన్ని టూల్స్",navDir:"డైరెక్టరీ",navRes:"పరిశోధన",navSettings:"సెట్టింగ్‌లు",searchPh:"పైల్‌లో వెతకండి…",heroH:"ఫైళ్లు మరియు డేటాతో పని చేయండి, <span class=\"hl\">అప్‌లోడ్ చేయకుండానే.</span>",universalDrop:"యూనివర్సల్ డ్రాప్",dropTitle:"ఏదైనా వదలండి",dropSub:"అది ఏమిటో మేము కనుక్కుంటాం.",chooseFile:"ఫైల్ ఎంచుకోండి",pasteBtn:"అతికించండి",localNote:"ఏదీ ఈ పరికరం దాటి వెళ్లదు",quickActions:"శీఘ్ర చర్యలు",mostUsed:"అత్యధికంగా ఉపయోగించినవి",commonTasks:"సాధారణ పనులు",categories:"వర్గాలు",toolsCount:"{n} టూల్స్",allToolsN:"అన్ని {n} టూల్స్ →",featured:"ఫీచర్ చేసినవి",popular:"ప్రసిద్ధమైనవి",filterPh:"ఈ వర్గంలోని టూళ్లను వడపోయండి…",sortRecommended:"సిఫార్సు చేసినవి",sortPopular:"ప్రసిద్ధమైనవి",sortRecent:"ఇటీవల ఉపయోగించినవి",sortAZ:"A–Z",privacyH:"రూపకల్పన ద్వారా ప్రైవేట్",privacy1:"ఏదీ అప్‌లోడ్ కాదు — ప్రతి టూల్ ఈ పరికరంలో, ఈ ట్యాబ్‌లో నడుస్తుంది.",privacy2:"ఖాతా లేదు, మరియు మీ ఫైళ్లు మరియు టెక్స్ట్ ఎప్పుడూ ట్రాక్ చేయబడవు లేదా లాగ్ చేయబడవు.",privacy3:"ఇష్టమైనవి, ఇటీవలివి మరియు సెట్టింగ్‌లు ఈ బ్రౌజర్‌లోనే గుర్తుంచుకుంటాయి — ఏదీ ఎక్కడికీ పంపబడదు, Settingsలోని Clear data వాటిని తుడిచేస్తుంది.",faqH:"ప్రశ్నలు",faq1q:"Stackpile నిజంగా ఉచితమా?",faq1a:"అవును. ప్రతి టూల్ మీ బ్రౌజర్‌లో నడుస్తుంది, కాబట్టి మీపై వేయడానికి సర్వర్ బిల్లు లేదు — ఖాతా లేదు, వాటర్‌మార్క్ లేదు, ఫైల్‌కు పరిమితులు లేవు.",faq2q:"నా ఫైళ్లు ఎక్కడికి వెళతాయి?",faq2a:"ఎక్కడికీ కాదు. ఫైళ్లు మీ పరికరంలో ప్రాసెస్ చేయబడతాయి, ఎప్పుడూ అప్‌లోడ్ చేయబడవు. చిన్న ప్రాధాన్యతలు మాత్రమే (ఇష్టమైనవి, ఇటీవలివి, సెట్టింగ్‌లు, భాష) ఈ బ్రౌజర్‌లో గుర్తుంచుకుంటాయి, Settingsలోని Clear data వాటిని తుడిచేస్తుంది.",faq3q:"కొన్ని AI టూల్స్ ముందు మోడల్‌ను ఎందుకు డౌన్‌లోడ్ చేస్తాయి?",faq3a:"AI టూల్స్ మీ పరికరంలో ఓపెన్ మోడల్‌లను నడుపుతాయి. మొదటి రన్ మోడల్‌ను డౌన్‌లోడ్ చేస్తుంది — దాని పరిమాణం టూల్‌పై పేర్కొనబడింది — ఆ తర్వాత అది ట్యాబ్‌లో, ఆఫ్‌లైన్‌లో కూడా పనిచేస్తుంది.",faq4q:"నేను Stackpileను ఆఫ్‌లైన్‌లో ఉపయోగించవచ్చా?",faq4a:"పేజీ లోడ్ అయిన తర్వాత, చాలా టూల్స్ కనెక్షన్ లేకుండా పనిచేస్తూనే ఉంటాయి, ఎందుకంటే ప్రతిదీ స్థానికంగా నడుస్తుంది. AI టూళ్లకు ముందు వాటి ఒకసారి మోడల్ డౌన్‌లోడ్ కూడా అవసరం.",faq5q:"ఏ టూల్స్ పాక్షికం?",faq5a:"కొన్ని టూల్‌పైనే “పాక్షికం” అని చెబుతాయి — వీడియో మార్పిడి నిజ సమయంలో మళ్లీ ఎన్‌కోడ్ చేస్తుంది, మరియు PDF నుండి PPTX టెక్స్ట్‌ను ఉంచుతుంది, లేఅవుట్‌ను కాదు. పరిశోధన వీక్షణం ఏది షిప్ చేయబడిందో మరియు ఏది కాదో ఖచ్చితంగా జాబితా చేస్తుంది.",footFav:"ఇష్టమైనవి",footRecent:"ఇటీవలివి",back:"← వెనుకకు",inputL:"ఇన్‌పుట్",outputL:"అవుట్‌పుట్",runBtn:"రన్ చేయండి",runningL:"రన్ అవుతోంది…",loadSample:"నమూనా లోడ్ చేయండి",clearBtn:"క్లియర్ చేయండి",copyOutput:"అవుట్‌పుట్ కాపీ చేయండి",downloadOutput:"అవుట్‌పుట్ డౌన్‌లోడ్ చేయండి",howToUse:"ఎలా ఉపయోగించాలి",howInput:"ఇన్‌పుట్",howOutput:"అవుట్‌పుట్",howCopy:"కాపీ",howCopied:"కాపీ అయింది ✓",howT1:"మీ ఇన్‌పుట్‌ను ఇన్‌పుట్ బాక్స్‌లో అతికించండి లేదా టైప్ చేయండి — లేదా అంతర్నిర్మిత ఉదాహరణ నుండి ప్రారంభించడానికి “నమూనా లోడ్ చేయండి” నొక్కండి.",howT2:"“రన్ చేయండి” నొక్కండి (లేదా Ctrl+Enter). ప్రతిదీ మీ బ్రౌజర్‌లో స్థానికంగా నడుస్తుంది.",howT3:"ఫలితాన్ని అవుట్‌పుట్ బాక్స్‌లో చదవండి.",howT4:"దానిని కాపీ చేయడానికి “అవుట్‌పుట్ కాపీ చేయండి” నొక్కండి, లేదా టెక్స్ట్ ఫైల్‌గా సేవ్ చేయడానికి “అవుట్‌పుట్ డౌన్‌లోడ్ చేయండి”.",howW1:"పైన ఉన్న ప్యానెల్‌లోని నియంత్రణలను ఉపయోగించండి — ఈ టూల్ లైవ్ మరియు ఇంటరాక్టివ్, రన్ దశ లేదు.",howW2:"అది ఉత్పత్తి చేసేది ఏదైనా (ఫైల్, ప్రివ్యూ, టైమర్) అక్కడే ప్యానెల్‌లో నవీకరించబడుతుంది.",howW3:"టూల్ డౌన్‌లోడ్‌ను అందించే చోట, బటన్ ప్యానెల్‌లో లేదా దాని క్రింద ఉన్న ఆకుపచ్చ డౌన్‌లోడ్ బార్‌లో కనిపిస్తుంది.",howI1:"పైన ఉన్న పికర్‌తో ఇమేజ్‌ను ఎంచుకోండి, లేదా దానిని ఈ ప్యానెల్‌పైకి లాగి వదలండి.",howI2:"టూల్ చూపించే ఎంపికలను సెట్ చేయండి (గరిష్ట వెడల్పు, నాణ్యత).",howI3:"రన్ బటన్‌ను నొక్కండి — ఇమేజ్ మీ పరికరంలో ప్రాసెస్ చేయబడుతుంది, ఎప్పుడూ అప్‌లోడ్ చేయబడదు.",howI4:"ఫలితం ప్యానెల్‌లో దాని స్వంత “డౌన్‌లోడ్” బటన్‌తో కనిపిస్తుంది — సేవ్ చేయడానికి దానిని నొక్కండి.",howF1:"పైన ఉన్న పికర్‌తో ఫైల్(ల)ను ఎంచుకోండి, లేదా వాటిని ఈ ప్యానెల్‌పైకి లాగి వదలండి.",howF1multi:" ఈ టూల్ అనేక ఫైళ్లను అంగీకరిస్తుంది.",howF2:"టూల్ చూపించే ఏవైనా ఎంపికలను సెట్ చేయండి — అవి పికర్ క్రింద కనిపిస్తాయి.",howF3:"రన్ బటన్‌ను నొక్కండి. ప్రాసెసింగ్ మీ పరికరంలో జరుగుతుంది; ఏదీ అప్‌లోడ్ చేయబడదు.",howF4:"అది పూర్తయినప్పుడు, మీ ఫైల్‌ను సేవ్ చేయడానికి ప్యానెల్ క్రింద ఉన్న ఆకుపచ్చ బార్‌లోని “⬇ డౌన్‌లోడ్ …” బటన్‌ను నొక్కండి.",howInText:"ఇన్‌పుట్ బాక్స్‌లో టైప్ చేసిన లేదా అతికించిన టెక్స్ట్.",howInTextSample:" ఈ టూల్ నమూనా ఇప్పటికే లోడ్ చేసి రన్ చేసి తెరుచుకుంటుంది.",howOutText:"అవుట్‌పుట్ బాక్స్‌లో టెక్స్ట్ — దానిని కాపీ చేయండి, లేదా .txt ఫైల్‌గా డౌన్‌లోడ్ చేయండి.",howInWidget:"ప్యానెల్ ఏది అడిగినా — టెక్స్ట్, ఫైళ్లు, లేదా కేవలం స్క్రీన్‌పై నియంత్రణలు.",howOutWidget:"ప్యానెల్‌లో లైవ్ ఫలితం — ప్రివ్యూ, టైమర్, లేదా డౌన్‌లోడ్ చేయదగిన ఫైల్.",howInImage:"మీ పరికరం నుండి ఒక ఇమేజ్ ఫైల్ (PNG, JPG, WebP మరియు మీ బ్రౌజర్ తెరవగల ఇతర ఫార్మాట్‌లు).",howOutImage:"ప్రాసెస్ చేసిన ఇమేజ్, ప్యానెల్‌లో ప్రివ్యూ చేయబడింది, ప్రివ్యూ క్రింద ఉన్న డౌన్‌లోడ్ బటన్‌తో సేవ్ చేయబడింది.",howInFile:"మీ పరికరం నుండి ఫైల్(లు)",howAccepts:" — అంగీకరిస్తుంది: ",howAnyType:" — ఏ ఫైల్ రకం అయినా",howOutPdf:"కొత్త PDF ఫైల్, ప్యానెల్ క్రింద ఉన్న ఆకుపచ్చ బార్‌లోని ట్యాప్-టు-డౌన్‌లోడ్ బటన్ ద్వారా అందించబడింది.",howOutFile:"ప్రాసెస్ చేసిన ఫైల్, ప్యానెల్ క్రింద ఉన్న ఆకుపచ్చ బార్‌లోని ట్యాప్-టు-డౌన్‌లోడ్ బటన్ ద్వారా అందించబడింది; కొన్ని టూల్స్ ఫలిత ప్రాంతంలో నివేదికను కూడా చూపిస్తాయి.",howExSample:"ఉదాహరణ — ఈ టూల్ పనిచేసే నమూనా",howBuilt:"ఇది ఎలా నిర్మించబడింది",howCode:"ఈ టూల్ నడిపే కోడ్",howSampleIn:"— నమూనా ఇన్‌పుట్ —",howOutputMark:"— అవుట్‌పుట్ —",howNoInput:"(ఇన్‌పుట్ అవసరం లేదు — ఈ టూల్ దాని ఎంపికల నుండే పనిచేస్తుంది)",howNoSample:"(మీ స్వంత ఇన్‌పుట్‌ను అతికించండి — ఈ టూల్‌కు అంతర్నిర్మిత నమూనా లేదు)",howPressRun:"(రన్ నొక్కండి — ఫలితం ఇక్కడ మరియు అవుట్‌పుట్ బాక్స్‌లో కనిపిస్తుంది)",chooseImageL:"ఇమేజ్‌ను ఎంచుకోండి — లేదా దానిని ఈ ప్యానెల్‌పైకి లాగి వదలండి",chooseFilesL:"ఫైల్(ల)ను ఎంచుకోండి — లేదా వాటిని ఈ ప్యానెల్‌పైకి లాగి వదలండి",maxWidthL:"గరిష్ట వెడల్పు (px)",qualityL:"JPEG నాణ్యత",dlReady:"మీ ఫైల్ సిద్ధంగా ఉంది — డౌన్‌లోడ్ చేయడానికి నొక్కండి:",libTitle:"మీ లైబ్రరీ",libDesc:"ఇటీవల తెరిచిన టూల్స్ మరియు మీరు స్టార్ చేసిన టూల్స్ — ఈ బ్రౌజర్‌లో, ఈ పరికరంలోనే గుర్తుంచుకుంటాయి. షేర్డ్ పరికరంలో, అప్పగించే ముందు Settingsలో వాటిని క్లియర్ చేయండి.",recentH:"ఇటీవలివి",favH:"ఇష్టమైనవి",libEmptyRecent:"ఇంకా ఏమీ లేదు — మీరు తెరిచే టూల్స్ ఇక్కడ కనిపిస్తాయి.",libEmptyFav:"ఇంకా ఏమీ పిన్ చేయలేదు — ఏదైనా టూల్‌ను ఇక్కడ ఉంచడానికి దాని నక్షత్రాన్ని నొక్కండి.",wbHeadSub:"{n} టూల్స్ — ఒకదాన్ని ఎంచుకుని ఇక్కడ రన్ చేయండి",dirHeadSub:"{n} డేటా-స్టాక్ టూల్స్ — ప్రతి ఒక్కటి ఇంట్లోనే తెరుచుకుంటుంది",settingsDesc:"ఈ బ్రౌజర్‌లో, ఈ పరికరంలోనే సేవ్ అవుతాయి — రీలోడ్ తర్వాత కూడా ఉంటాయి. షేర్డ్ పరికరంలో ఈ బ్రౌజర్ ప్రొఫైల్ వాడే ఎవరైనా వాటిని చూడవచ్చు; కింద ఉన్న Clear data అన్నీ తొలగిస్తుంది.",setThemeH:"థీమ్",setThemeSub:"క్రీమ్ అనేది క్లాసిక్ Stackpile రూపం; డార్క్ రాత్రిపూట మీ కళ్ళకు విశ్రాంతి ఇస్తుంది.",themeCream:"క్రీమ్",themeDark:"డార్క్",setDefCatH:"డిఫాల్ట్ వర్గం",setDefCatSub:"వర్క్‌బెంచ్‌ను ఈ వర్గం యొక్క మొదటి టూల్ వద్ద తెరవండి.",defCatOpt:"వర్క్‌బెంచ్ డిఫాల్ట్ (JSON ఫార్మాటర్)",setImgQH:"ఇమేజ్ డౌన్‌లోడ్ నాణ్యత",setImgQSub:"ఇమేజ్ టూల్స్ ఉపయోగించే డిఫాల్ట్ JPEG నాణ్యత.",imgQ60:"60% — అతి చిన్న ఫైళ్లు",imgQ80:"80% — సమతుల్యం",imgQ92:"92% — ఉత్తమ నాణ్యత",setAiH:"పరికరంలో AI మోడల్‌లు",setAiSub:"AI టూల్స్ మొదటిసారి రన్ అయినప్పుడు వాటి మోడల్‌ను డౌన్‌లోడ్ చేస్తాయి. ఆటో టూల్ దాని నమూనాతో తెరుచుకున్న వెంటనే డౌన్‌లోడ్ చేయడం ప్రారంభించడానికి అనుమతిస్తుంది; రన్‌పై మాత్రమే మీరు రన్ నొక్కే వరకు వేచి ఉంటుంది.",aiAutoL:"ఆటో",aiManualL:"రన్‌పై మాత్రమే",setFavH:"ఇష్టమైనవి",setFavSub:"మీరు ఇష్టమైనదిగా పిన్ చేసిన ప్రతి టూల్‌ను క్లియర్ చేయండి.",setRecentH:"ఇటీవలివి",setRecentSub:"మీరు ఇటీవల తెరిచిన టూళ్ల జాబితాను క్లియర్ చేయండి.",clearFavBtn:"ఇష్టమైనవి క్లియర్ చేయండి",clearRecentBtn:"ఇటీవలివి క్లియర్ చేయండి",footerText:"ఈ పేజీలోని ప్రతిదీ మీ బ్రౌజర్‌లో నడుస్తుంది — వర్క్‌బెంచ్ టూల్స్ మరియు ప్రతి డైరెక్టరీ టూల్ యొక్క ఇంట్లో స్టార్టర్ జనరేటర్. అధికారిక-సైట్ లింక్‌లు డాక్స్ మరియు సైన్-అప్ కోసం చిన్న ద్వితీయ లింక్‌గా మాత్రమే ఉంచబడ్డాయి. Snowflake క్రెడిట్ ధరలు ఎడిషన్ మరియు ప్రాంతం ప్రకారం మారుతూ ఉంటాయి — కాలిక్యులేటర్ మీరు నమోదు చేసిన ప్రతి-క్రెడిట్ ధరను ఉపయోగిస్తుంది.",priceAny:"ఏ ధర అయినా",priceOpen:"ఓపెన్ సోర్స్",priceFree:"ఉచిత శ్రేణి",pricePaid:"చెల్లించినది",priceFreemium:"ఫ్రీమియం",allCats:"అన్ని వర్గాలు",dirEmptyT:"ఏ డైరెక్టరీ టూల్ సరిపోలలేదు — వేరే శోధన లేదా వర్గాన్ని ప్రయత్నించండి.",useInHouse:"ఇంట్లో ఉపయోగించండి →",bestFor:"దీనికి ఉత్తమం:",noMatch:"ఏ టూల్ సరిపోలలేదు.",catPrefix:"వర్గం: ",chooseFirst:"ముందు ఫైల్‌ను ఎంచుకోండి.",chooseImageFirst:"ముందు ఇమేజ్‌ను ఎంచుకోండి.",selectedMsg:"ఎంచుకున్నారు: {names} — ఇప్పుడు రన్ నొక్కండి.",doneMsg:"పూర్తయింది.",copiedMsg:"అవుట్‌పుట్ కాపీ అయింది.",nothingCopy:"ఇంకా కాపీ చేయడానికి ఏమీ లేదు — ముందు టూల్‌ను రన్ చేయండి.",nothingDl:"ఇంకా డౌన్‌లోడ్ చేయడానికి ఏమీ లేదు — ముందు టూల్‌ను రన్ చేయండి.",sampleNone:"ఈ టూల్‌కు నమూనా లేదు — పైన మీ స్వంత ఇన్‌పుట్‌ను అతికించండి, లేదా అది ఎంపికల నుండే పనిచేస్తే కేవలం రన్ నొక్కండి.",aiSampleNote:"నమూనా లోడ్ అయింది. మోడల్ డౌన్‌లోడ్‌లు సెట్టింగ్‌లలో “రన్‌పై మాత్రమే”గా సెట్ చేయబడ్డాయి — మీరు ఈ టూల్ యొక్క మోడల్‌ను డౌన్‌లోడ్ చేయడానికి సిద్ధంగా ఉన్నప్పుడు రన్ నొక్కండి.",dzDrag:"ఫైల్(ల)ను ఇక్కడ లాగి వదలండి, లేదా",dzBrowse:"బ్రౌజ్ చేయండి",dzPaste:"అతికించండి",dzClear:"క్లియర్ చేయండి",dzDone:"పూర్తయింది — మీ ఫలితం క్రింద సిద్ధంగా ఉంది.",dzWorking:"పనిచేస్తోంది…",pressCtrlV:"అతికించడానికి Ctrl+V నొక్కండి",langLabel:"భాష",langNote:"శీర్షికలు, బటన్‌లు మరియు వర్గాలు మీరు ఎంచుకున్న భాషకు మారతాయి, మీ ఎంపిక ఈ బ్రౌజర్‌లో గుర్తుంచుకుంటుంది. టూల్ పేర్లు మరియు వివరణలు ప్రస్తుతానికి ఇంగ్లీష్‌లోనే ఉంటాయి, టూల్ ఫలితాలు అవి ఉన్నట్లుగానే ఉంటాయి. పాఠ్యాన్ని అనువదించడానికి భాషా టూల్స్ వాడండి:",langModalTitle:"మీ భాషను ఎంచుకోండి",langSearchPh:"భాషలను వెతకండి…",langModalNote:"శీర్షికలు, బటన్‌లు మరియు వర్గాలు మీరు ఎంచుకున్న భాషకు మారతాయి, మీ ఎంపిక ఈ బ్రౌజర్‌లో గుర్తుంచుకుంటుంది. టూల్ పేర్లు మరియు వివరణలు ప్రస్తుతానికి ఇంగ్లీష్‌లోనే ఉంటాయి. టూల్ ఫలితాలు అవి ఉన్నట్లుగానే ఉంటాయి.",imgCompress:"ఇమేజ్‌ను కుదించండి",imgBase64:"Base64గా మార్చండి",imgConvert:"ఇమేజ్‌ను మార్చండి",imgResize:"ఇమేజ్ పరిమాణం మార్చండి",imgGrayscale:"గ్రేస్కేల్‌గా మార్చండి",imgRotate:"90° తిప్పండి",imgFlip:"అడ్డంగా తిప్పండి",imgPalette:"ప్యాలెట్‌ను సంగ్రహించండి",imgWebp:"WebPగా మార్చండి",imgCropSq:"చతురస్రంగా కత్తిరించండి",imgInvert:"రంగులను తిరగబెట్టండి",imgMeme:"మీమ్ చేయండి",imgApply:"సవరణలను వర్తింపజేయండి",imgFrameShot:"స్క్రీన్‌షాట్‌ను ఫ్రేమ్ చేయండి",imgSocial:"సోషల్ ఇమేజ్‌ను చేయండి",imgFrameDevice:"పరికరంలో ఫ్రేమ్ చేయండి",imgRedact:"ప్రాంతాన్ని దాచండి"},
ja:{tagline:"データスタック・ツールキット",pageTitle:"Stackpile",navHome:"ホーム",navAll:"すべてのツール",navDir:"ディレクトリ",navRes:"リサーチ",navSettings:"設定",searchPh:"パイルを検索…",heroH:"ファイルとデータを、<span class=\"hl\">アップロードせずに扱えます。</span>",universalDrop:"ユニバーサルドロップ",dropTitle:"何でもドロップ",dropSub:"何のファイルか判別します。",chooseFile:"ファイルを選ぶ",pasteBtn:"貼り付け",localNote:"データが端末から出ることはありません",quickActions:"クイックアクション",mostUsed:"よく使われる",commonTasks:"よくあるタスク",categories:"カテゴリ",toolsCount:"{n} ツール",allToolsN:"全 {n} ツール →",featured:"注目",popular:"人気",filterPh:"このカテゴリのツールを絞り込む…",sortRecommended:"おすすめ",sortPopular:"人気順",sortRecent:"最近使った順",sortAZ:"A–Z",privacyH:"設計からプライベート",privacy1:"何もアップロードされません — すべてのツールはこの端末、このタブで動作します。",privacy2:"アカウント不要。あなたのファイルやテキストが追跡・記録されることは決してありません。",privacy3:"お気に入り、最近使ったもの、設定はこのブラウザの中だけに記憶されます — どこにも送信されず、設定の「データを消去」で消せます。",faqH:"よくある質問",faq1q:"Stackpileは本当に無料ですか？",faq1a:"はい。すべてのツールはブラウザで動作するため、あなたに転嫁するサーバー費用がありません — アカウント不要、透かしなし、ファイルごとの制限なし。",faq2q:"私のファイルはどこへ行きますか？",faq2a:"どこにも行きません。ファイルはあなたの端末で処理され、アップロードされることは決してありません。このブラウザに記憶されるのは小さな設定（お気に入り、最近使ったもの、設定、言語）だけで、設定の「データを消去」で消せます。",faq3q:"一部のAIツールが最初にモデルをダウンロードするのはなぜですか？",faq3a:"AIツールはあなたの端末でオープンモデルを実行します。初回実行時にモデルをダウンロードします — そのサイズはツールに明記されています — その後はタブ内で、オフラインでも動作します。",faq4q:"Stackpileはオフラインで使えますか？",faq4a:"ページが読み込まれれば、ほとんどのツールは接続なしで動作し続けます。すべてがローカルで動作するためです。AIツールは事前に一度だけのモデルダウンロードも必要です。",faq5q:"どのツールが部分的ですか？",faq5a:"いくつかはツール自体に「部分的」と書かれています — 動画変換はリアルタイムで再エンコードし、PDFからPPTXはレイアウトではなくテキストを保持します。リサーチ画面には、何が出荷され何が出荷されていないかが正確にリストされています。",footFav:"お気に入り",footRecent:"最近",back:"← 戻る",inputL:"入力",outputL:"出力",runBtn:"実行",runningL:"実行中…",loadSample:"サンプルを読み込む",clearBtn:"クリア",copyOutput:"出力をコピー",downloadOutput:"出力をダウンロード",howToUse:"使い方",howInput:"入力",howOutput:"出力",howCopy:"コピー",howCopied:"コピーしました ✓",howT1:"入力ボックスに入力を貼り付けるか入力します — または「サンプルを読み込む」をタップして組み込みの例から始めます。",howT2:"「実行」を押します（またはCtrl+Enter）。すべてがブラウザでローカルに動作します。",howT3:"結果を出力ボックスで読みます。",howT4:"「出力をコピー」をタップしてコピーするか、「出力をダウンロード」でテキストファイルとして保存します。",howW1:"上のパネルのコントロールを使います — このツールはライブでインタラクティブです。実行ステップはありません。",howW2:"それが生み出すもの（ファイル、プレビュー、タイマー）はすべて、そのパネル内で更新されます。",howW3:"ツールがダウンロードを提供する場所では、ボタンがパネル内、またはその下の緑のダウンロードバーに表示されます。",howI1:"上のピッカーで画像を選ぶか、このパネルにドラッグ＆ドロップします。",howI2:"ツールが表示するオプション（最大幅、品質）を設定します。",howI3:"実行ボタンを押します — 画像はあなたの端末で処理され、アップロードされることは決してありません。",howI4:"結果は独自の「ダウンロード」ボタンとともにパネルに表示されます — タップして保存します。",howF1:"上のピッカーでファイルを選ぶか、このパネルにドラッグ＆ドロップします。",howF1multi:" このツールは複数のファイルを受け付けます。",howF2:"ツールが表示するオプションを設定します — ピッカーの下に表示されます。",howF3:"実行ボタンを押します。処理はあなたの端末で行われます。何もアップロードされません。",howF4:"完了したら、パネルの下の緑のバーの「⬇ ダウンロード…」ボタンをタップしてファイルを保存します。",howInText:"入力ボックスに入力または貼り付けされたテキスト。",howInTextSample:" このツールはサンプルがすでに読み込まれ実行された状態で開きます。",howOutText:"出力ボックスのテキスト — コピーするか、.txtファイルとしてダウンロードします。",howInWidget:"パネルが求めるもの — テキスト、ファイル、または画面上のコントロールだけ。",howOutWidget:"パネル内のライブ結果 — プレビュー、タイマー、またはダウンロード可能なファイル。",howInImage:"あなたの端末からの画像ファイル1つ（PNG、JPG、WebP、その他ブラウザが開ける形式）。",howOutImage:"処理された画像。パネルでプレビューされ、プレビューの下のダウンロードボタンで保存されます。",howInFile:"あなたの端末からのファイル",howAccepts:" — 受け付ける形式: ",howAnyType:" — あらゆるファイル形式",howOutPdf:"新しいPDFファイル。パネルの下の緑のバーのタップでダウンロードできるボタンで提供されます。",howOutFile:"処理されたファイル。パネルの下の緑のバーのタップでダウンロードできるボタンで提供されます。一部のツールは結果エリアにレポートも表示します。",howExSample:"例 — このツールが扱うサンプル",howBuilt:"仕組み",howCode:"このツールが実行するコード",howSampleIn:"— サンプル入力 —",howOutputMark:"— 出力 —",howNoInput:"（入力は不要です — このツールはオプションだけで動作します）",howNoSample:"（独自の入力を貼り付けてください — このツールには組み込みサンプルがありません）",howPressRun:"（実行を押してください — 結果はこここと出力ボックスに表示されます）",chooseImageL:"画像を選んでください — またはこのパネルにドラッグ＆ドロップ",chooseFilesL:"ファイルを選んでください — またはこのパネルにドラッグ＆ドロップ",maxWidthL:"最大幅 (px)",qualityL:"JPEG品質",dlReady:"ファイルの準備ができました — タップしてダウンロード:",libTitle:"あなたのライブラリ",libDesc:"最近開いたツールとスターを付けたツール — このブラウザ、この端末に記憶されます。共有端末では、渡す前に設定で消去してください。",recentH:"最近",favH:"お気に入り",libEmptyRecent:"まだ何もありません — 開いたツールがここに表示されます。",libEmptyFav:"まだ何もピン留めされていません — ツールの星をタップしてここに保持します。",wbHeadSub:"{n} ツール — 1つ選んでここで実行",dirHeadSub:"{n} のデータスタックツール — すべて社内で開きます",settingsDesc:"このブラウザ、この端末に保存され、再読み込みしても残ります。共有端末では、このブラウザプロファイルを使う人なら誰でも見られます。下の「データを消去」ですべて削除できます。",setThemeH:"テーマ",setThemeSub:"クリームはStackpileのクラシックな外観です。ダークは夜に目を休ませます。",themeCream:"クリーム",themeDark:"ダーク",setDefCatH:"デフォルトカテゴリ",setDefCatSub:"ワークベンチをこのカテゴリの最初のツールで開きます。",defCatOpt:"ワークベンチのデフォルト（JSONフォーマッター）",setImgQH:"画像ダウンロード品質",setImgQSub:"画像ツールが使うデフォルトのJPEG品質。",imgQ60:"60% — 最も小さいファイル",imgQ80:"80% — バランス",imgQ92:"92% — 最高品質",setAiH:"デバイス上のAIモデル",setAiSub:"AIツールは初回実行時にモデルをダウンロードします。自動では、ツールがサンプルとともに開くとすぐにダウンロードを開始します。実行時のみでは、実行を押すまで待ちます。",aiAutoL:"自動",aiManualL:"実行時のみ",setFavH:"お気に入り",setFavSub:"お気に入りとしてピン留めしたすべてのツールをクリアします。",setRecentH:"最近",setRecentSub:"最近開いたツールのリストをクリアします。",clearFavBtn:"お気に入りをクリア",clearRecentBtn:"最近をクリア",footerText:"このページのすべてはブラウザで動作します — ワークベンチツールと、すべてのディレクトリツールの社内スタータージェネレーターです。公式サイトへのリンクは、ドキュメントとサインアップのための小さな副次的リンクとしてのみ保持されています。Snowflakeのクレジット価格はエディションとリージョンによって異なります — 計算機はあなたが入力したクレジット単価を使用します。",priceAny:"すべての価格",priceOpen:"オープンソース",priceFree:"無料ティア",pricePaid:"有料",priceFreemium:"フリーミアム",allCats:"すべてのカテゴリ",dirEmptyT:"一致するディレクトリツールがありません — 別の検索またはカテゴリをお試しください。",useInHouse:"社内で使う →",bestFor:"最適:",noMatch:"一致するツールがありません。",catPrefix:"カテゴリ: ",chooseFirst:"まずファイルを選んでください。",chooseImageFirst:"まず画像を選んでください。",selectedMsg:"選択済み: {names} — 実行を押してください。",doneMsg:"完了。",copiedMsg:"出力をコピーしました。",nothingCopy:"まだコピーするものがありません — まずツールを実行してください。",nothingDl:"まだダウンロードするものがありません — まずツールを実行してください。",sampleNone:"このツールにはサンプルがありません — 上に独自の入力を貼り付けるか、オプションだけで動作する場合は実行を押してください。",aiSampleNote:"サンプルを読み込みました。モデルのダウンロードは設定で「実行時のみ」に設定されています — このツールのモデルをダウンロードする準備ができたら実行を押してください。",dzDrag:"ここにファイルをドラッグ＆ドロップ、または",dzBrowse:"参照",dzPaste:"貼り付け",dzClear:"クリア",dzDone:"完了 — 結果は下に準備できています。",dzWorking:"処理中…",pressCtrlV:"貼り付けるにはCtrl+Vを押してください",langLabel:"言語",langNote:"見出し、ボタン、カテゴリが選んだ言語に切り替わり、選択はこのブラウザに記憶されます。ツールの名前と説明は当面英語のままで、ツールの結果もそのままです。テキスト自体の翻訳には言語ツールをお使いください:",langModalTitle:"言語を選んでください",langSearchPh:"言語を検索…",langModalNote:"見出し、ボタン、カテゴリが選んだ言語に切り替わり、選択はこのブラウザに記憶されます。ツールの名前と説明は当面英語のままです。ツールの結果はそのままです。",imgCompress:"画像を圧縮",imgBase64:"Base64に変換",imgConvert:"画像を変換",imgResize:"画像のサイズを変更",imgGrayscale:"グレースケールに変換",imgRotate:"90°回転",imgFlip:"水平に反転",imgPalette:"パレットを抽出",imgWebp:"WebPに変換",imgCropSq:"正方形に切り取る",imgInvert:"色を反転",imgMeme:"ミームを作成",imgApply:"編集を適用",imgFrameShot:"スクリーンショットを額装",imgSocial:"ソーシャル画像を作成",imgFrameDevice:"デバイスに額装",imgRedact:"領域を隠す"}
};
function applyLang(code){
  CUR_LANG=I18N[code]?code:"en";
  var dict=I18N[CUR_LANG];
  /* Keys a language lacks fall back to English, never to the previous language's text. */
  var EN_DICT=I18N.en;
  document.documentElement.lang=CUR_LANG;
  document.documentElement.dir=(CUR_LANG==="ar"||CUR_LANG==="ur"||CUR_LANG==="fa")?"rtl":"ltr";
  document.title=dict.pageTitle||"Stackpile";
  if(typeof updateSiteMeta==="function")updateSiteMeta();
  Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"),function(el){
    var k=el.getAttribute("data-i18n");var v=dict[k]||EN_DICT[k];if(v)el.textContent=v;
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-html]"),function(el){
    var k=el.getAttribute("data-i18n-html");var v=dict[k]||EN_DICT[k];if(v)el.innerHTML=v;
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-ph]"),function(el){
    var k=el.getAttribute("data-i18n-ph");var v=dict[k]||EN_DICT[k];if(v)el.setAttribute("placeholder",v);
  });
  /* Dynamic chrome re-renders in the new language */
  var st3=document.getElementById("statTools3");if(st3)st3.textContent=TOOLS.length;
  var wbSub=document.getElementById("wbHeadSub");if(wbSub)wbSub.textContent=tStr("wbHeadSub").replace("{n}",TOOLS.length);
  var dirSub=document.getElementById("dirHeadSub");if(dirSub)dirSub.textContent=tStr("dirHeadSub").replace("{n}",DIR.length);
  if(typeof renderChrome==="function")renderChrome();
  if(typeof renderToolList==="function")renderToolList();
  if(typeof renderLibrary==="function")renderLibrary();
  if(typeof renderChips==="function")renderChips();
  if(typeof renderDir==="function")renderDir();
  if(activeTool){
    /* Edge-localized first open (see selectTool): the guide slots on
       screen are already in this language; rebuilding them in English
       here reintroduces the flash page-translate then has to undo.
       A switch to any other language clears the preserve. */
    var spPres=window.__SP_DEPTH_PRESERVED;
    var spKeep=!!(spPres&&spPres.lang===CUR_LANG&&spPres.id===activeTool.id);
    if(!spKeep&&spPres){
      window.__SP_DEPTH_PRESERVED=null;
      ["toolName","toolDesc","toolTags","toolExtras","calcGuide","howTo"].forEach(function(k){
        var el=document.getElementById(k);if(el)el.removeAttribute("data-no-translate");
      });
    }
    if(!spKeep)document.getElementById("toolName").textContent=tName(activeTool);
    if(!spKeep)document.getElementById("toolDesc").textContent=(CUR_LANG!=="en"&&TOOL_I18N[CUR_LANG]&&TOOL_I18N[CUR_LANG][activeTool.id])?tDesc(activeTool):activeTool.desc;
    var ir=document.getElementById("imgRun");if(ir&&activeTool.special==="image")ir.textContent=imgRunLabel(activeTool.imgMode);
    if(typeof buildHowTo==="function"&&!spKeep)buildHowTo();
    if(typeof buildCalcGuide==="function"&&!spKeep)buildCalcGuide();
    var fn=document.getElementById("focusName");if(fn)fn.textContent=tName(activeTool);
    var fc=document.getElementById("focusCat");if(fc){fc.textContent=tStr("catPrefix")+tCat(activeTool.cat);fc.setAttribute("href","/"+(typeof spCatSlug==="function"?spCatSlug(activeTool.cat):"categories"));}
  }
  if(typeof refreshDropzones==="function")refreshDropzones();
  if(typeof renderCatView==="function"&&CATVIEW.cat)renderCatView();
  var lb=document.getElementById("langBtn");
  if(lb){var L=LANGS.filter(function(x){return x.code===CUR_LANG;})[0]||LANGS[0];lb.setAttribute("aria-label","Language — "+L.native);lb.title="Language: "+L.native;}
  var ls=document.getElementById("langSel");if(ls)ls.value=CUR_LANG;
}
/* ================= DEPTH PROGRAMME — studio workbenches =================
   Photo Editor, PDF Studio, Screenshot Studio, CSV/JSON upgrades, batch
   Image Compressor, live Regex preview, SQL explainer. All rebuilt
   in-house; every studio keeps its state in WIDGET.data and registers
   cleanup in WIDGET.stops so nothing leaks between tools. */
function stEl(id){return document.getElementById(id);}
function stMsg(id,text,ok){var m=stEl(id);if(!m)return;m.textContent=text||"";m.className="st-msg "+(ok===true?"ok":ok===false?"err":"");}
function stSlider(parent,id,label,min,max,step,val,unit,onInput,onChange){
  if(!parent)return null;
  var row=document.createElement("div");row.className="st-srow";
  var lab=document.createElement("label");lab.setAttribute("for",id);lab.textContent=label;
  var inp=document.createElement("input");inp.type="range";inp.id=id;inp.min=min;inp.max=max;inp.step=step;inp.value=val;inp.setAttribute("data-unit",unit||"");
  var v=document.createElement("span");v.className="val";v.id=id+"Val";v.textContent=val+(unit||"");
  inp.addEventListener("input",function(){v.textContent=inp.value+(unit||"");if(onInput)onInput(parseFloat(inp.value));});
  if(onChange)inp.addEventListener("change",function(){onChange(parseFloat(inp.value));});
  row.appendChild(lab);row.appendChild(inp);row.appendChild(v);parent.appendChild(row);
  return inp;
}
function stSetSlider(id,val){var i=stEl(id);if(i){i.value=val;var v=stEl(id+"Val");if(v)v.textContent=val+(i.getAttribute("data-unit")||"");}}
function stLoadImage(src){
  return new Promise(function(res,rej){
    var im=new Image();
    im.onload=function(){res(im);};
    im.onerror=function(){
      var nm=(src&&src.name)?"“"+src.name+"”":"That file";
      rej(new Error(nm+" could not be read as an image — it may be damaged, or a format this browser can’t open. Try a different copy, ideally JPG or PNG."));
    };
    if(typeof src==="string")im.src=src;else im.src=URL.createObjectURL(src);
  });
}
function stCanvasPos(e,cv){
  var r=cv.getBoundingClientRect();
  var cx=(e.touches&&e.touches[0])?e.touches[0].clientX:(e.clientX!==undefined?e.clientX:0);
  var cy=(e.touches&&e.touches[0])?e.touches[0].clientY:(e.clientY!==undefined?e.clientY:0);
  return {x:(cx-r.left)/r.width,y:(cy-r.top)/r.height};
}
function stWireDropPaste(stage,fileInput,handler){
  if(stage){
    stage.addEventListener("dragover",function(e){e.preventDefault();});
    stage.addEventListener("drop",function(e){e.preventDefault();if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0])handler(e.dataTransfer.files[0]);});
  }
  if(fileInput)fileInput.addEventListener("change",function(){if(fileInput.files&&fileInput.files[0])handler(fileInput.files[0]);fileInput.value="";});
  function onPaste(e){
    if(!document.body.classList.contains("focus"))return;
    var items=e.clipboardData&&e.clipboardData.items;if(!items)return;
    for(var i=0;i<items.length;i++){if(items[i].type&&items[i].type.indexOf("image/")===0){var f=items[i].getAsFile();if(f){handler(f);e.preventDefault();}break;}}
  }
  document.addEventListener("paste",onPaste);
  WIDGET.stops.push(function(){document.removeEventListener("paste",onPaste);});
}
function stFmtBytes(n){if(typeof fmtBytes==="function")return fmtBytes(n);if(n<1024)return n+" B";if(n<1048576)return (n/1024).toFixed(1)+" KB";return (n/1048576).toFixed(2)+" MB";}

/* ================= PHOTO EDITOR ================= */
var PE_ADJ=[
  ["exposure","Exposure",-2,2,0.05,0],["brightness","Brightness",40,180,1,100],["contrast","Contrast",40,200,1,100],
  ["highlights","Highlights",-100,100,1,0],["shadows","Shadows",-100,100,1,0],
  ["saturation","Saturation",0,220,1,100],["vibrance","Vibrance",-100,100,1,0],
  ["temperature","Temperature",-100,100,1,0],["tint","Tint",-100,100,1,0],
  ["sepia","Sepia tone",0,100,1,0],["sharpness","Sharpness",0,100,1,0],["blur","Blur",0,10,0.1,0],
  ["vignette","Vignette",0,100,1,0],["grain","Grain",0,100,1,0]
];
var PE_FILTERS={
  "None":{},
  "Vivid":{saturation:140,contrast:112,vibrance:30},
  "Warm":{temperature:35,saturation:115,brightness:104},
  "Cool":{temperature:-35,tint:-8,saturation:108},
  "Mono":{saturation:0,contrast:112},
  "Noir":{saturation:0,contrast:135,brightness:96,vignette:35},
  "Sepia":{sepia:70,saturation:88,contrast:104,brightness:103},
  "Fade":{contrast:88,brightness:112,saturation:82,highlights:-12},
  "Matte":{contrast:82,brightness:110,saturation:78,shadows:18},
  "Punch":{contrast:124,saturation:124,sharpness:30,vibrance:22},
  "Soft":{brightness:106,contrast:92,saturation:96,blur:1},
  "Dramatic":{contrast:130,shadows:-22,highlights:14,vignette:30,saturation:110}
};
function peDefaultAdj(){var o={};PE_ADJ.forEach(function(s){o[s[0]]=s[5];});return o;}
function initPhotoEd(){
  var d={img:null,name:"",adj:peDefaultAdj(),rot:0,flipH:false,flipV:false,straight:0,keystoneH:0,keystoneV:0,crop:null,ann:[],layers:[],selLayer:-1,
    frameW:0,frameColor:"#26190e",frameStyle:"none",caption:"",zoom:"fit",splitOn:false,baApi:null,
    tool:"move",color:"#f2517c",penW:8,txtSize:44,cropMode:false,draft:null,drag:null,hist:[],histI:-1,raf:0};
  WIDGET.data.pe=d;
  var cv=stEl("pe2Canvas"),ctx=cv.getContext("2d"),stageEl=stEl("pe2Stage");
  /* ---- control construction ---- */
  var adjBox=stEl("pe2Tab-adj");
  PE_ADJ.forEach(function(s){
    stSlider(adjBox,"pe2_"+s[0],s[1],s[2],s[3],s[4],s[5],"",function(v){d.adj[s[0]]=v;peDraw();},function(){pePushHist();});
  });
  stSlider(stEl("pe2Straight"),"pe2_straight","Straighten",-45,45,0.1,0,"°",function(v){d.straight=v;peDraw();},function(){pePushHist();});
  stSlider(stEl("pe2Keystone"),"pe2_kh","Keystone H",-35,35,1,0,"°",function(v){d.keystoneH=v;peDraw();},function(){pePushHist();});
  stSlider(stEl("pe2Keystone"),"pe2_kv","Keystone V",-35,35,1,0,"°",function(v){d.keystoneV=v;peDraw();},function(){pePushHist();});
  stSlider(stEl("pe2DrawSliders"),"pe2_penw","Brush / line width",2,60,1,8,"",function(v){d.penW=v;});
  stSlider(stEl("pe2DrawSliders"),"pe2_txtsize","Text size",12,120,1,44,"",function(v){d.txtSize=v;});
  stSlider(stEl("pe2FrameSliders"),"pe2_framew","Border width",0,60,1,0,"",function(v){d.frameW=v;peDraw();},function(){pePushHist();});
  stSlider(stEl("pe2QualRow"),"pe2_quality","Export quality",10,100,1,92,"%",null);
  /* ---- frame style presets ---- */
  var fpBox=stEl("pe2FramePresets");
  if(fpBox){
    Array.prototype.forEach.call(fpBox.querySelectorAll("[data-peframe]"),function(b){
      b.addEventListener("click",function(){
        Array.prototype.forEach.call(fpBox.querySelectorAll("[data-peframe]"),function(x){x.classList.remove("on");});
        b.classList.add("on");
        d.frameStyle=b.getAttribute("data-peframe")||"none";
        var cw=stEl("pe2CaptionWrap");if(cw)cw.hidden=d.frameStyle!=="polaroid";
        pePushHist();peDraw();
      });
    });
  }
  var capInp=stEl("pe2Caption");
  if(capInp){
    capInp.addEventListener("input",function(){d.caption=capInp.value;peDraw();});
    capInp.addEventListener("change",function(){pePushHist();});
  }
  /* ---- zoom toolbar ---- */
  function applyZoom(){
    var zv=stEl("pe2ZoomVal");
    var z100=stEl("pe2Zoom100"),zFit=stEl("pe2ZoomFit");
    if(z100)z100.classList.toggle("on",d.zoom===1);
    if(zFit)zFit.classList.toggle("on",d.zoom==="fit");
    if(!stageEl)return;
    if(d.zoom==="fit"){
      stageEl.classList.remove("st-scroll");
      cv.style.width="";cv.style.height="";
      if(zv)zv.textContent="Fit";
    }else{
      stageEl.classList.add("st-scroll");
      cv.style.width=Math.round(cv.width*d.zoom)+"px";
      cv.style.height=Math.round(cv.height*d.zoom)+"px";
      if(zv)zv.textContent=Math.round(d.zoom*100)+"%";
    }
  }
  if(stEl("pe2ZoomFit"))stEl("pe2ZoomFit").addEventListener("click",function(){d.zoom="fit";applyZoom();});
  if(stEl("pe2Zoom100"))stEl("pe2Zoom100").addEventListener("click",function(){d.zoom=1;applyZoom();});
  if(stEl("pe2ZoomIn"))stEl("pe2ZoomIn").addEventListener("click",function(){d.zoom=d.zoom==="fit"?1.25:Math.min(3,Math.round((d.zoom+0.25)*100)/100);applyZoom();});
  if(stEl("pe2ZoomOut"))stEl("pe2ZoomOut").addEventListener("click",function(){d.zoom=d.zoom==="fit"?0.75:Math.max(0.25,Math.round((d.zoom-0.25)*100)/100);applyZoom();});
  var fbox=stEl("pe2Filters");
  Object.keys(PE_FILTERS).forEach(function(name){
    var b=document.createElement("button");b.type="button";b.className="st-preset"+(name==="None"?" on":"");b.textContent=name;
    b.addEventListener("click",function(){
      Array.prototype.forEach.call(fbox.children,function(x){x.classList.remove("on");});b.classList.add("on");
      var base=peDefaultAdj(),p=PE_FILTERS[name];Object.keys(p).forEach(function(k){base[k]=p[k];});
      d.adj=base;peSyncAdjUI();pePushHist();peDraw();
    });
    fbox.appendChild(b);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-petab]"),function(tab){
    tab.addEventListener("click",function(){
      Array.prototype.forEach.call(document.querySelectorAll("[data-petab]"),function(t){t.classList.remove("on");});
      tab.classList.add("on");
      ["adj","filters","crop","draw","layers","export"].forEach(function(k){var p=stEl("pe2Tab-"+k);if(p)p.hidden=k!==tab.getAttribute("data-petab");});
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-petool]"),function(b){
    b.addEventListener("click",function(){
      Array.prototype.forEach.call(document.querySelectorAll("[data-petool]"),function(x){x.classList.remove("on");});
      b.classList.add("on");d.tool=b.getAttribute("data-petool");
    });
  });
  function peSyncAdjUI(){PE_ADJ.forEach(function(s){stSetSlider("pe2_"+s[0],d.adj[s[0]]);});}
  d._syncAdj=peSyncAdjUI;
  /* ---- history ---- */
  function snap(){
    return {adj:Object.assign({},d.adj),rot:d.rot,flipH:d.flipH,flipV:d.flipV,straight:d.straight,keystoneH:d.keystoneH,keystoneV:d.keystoneV,
      crop:d.crop?Object.assign({},d.crop):null,ann:JSON.parse(JSON.stringify(d.ann)),
      layers:d.layers.map(function(L){return {img:L.img,x:L.x,y:L.y,scale:L.scale,opacity:L.opacity,name:L.name,vis:L.vis};}),
      frameW:d.frameW,frameColor:d.frameColor,frameStyle:d.frameStyle,caption:d.caption};
  }
  function restore(s){
    d.adj=Object.assign({},s.adj);d.rot=s.rot;d.flipH=s.flipH;d.flipV=s.flipV;d.straight=s.straight;
    d.keystoneH=s.keystoneH||0;d.keystoneV=s.keystoneV||0;
    d.crop=s.crop?Object.assign({},s.crop):null;d.ann=JSON.parse(JSON.stringify(s.ann));d.layers=s.layers.slice();
    d.frameW=s.frameW;d.frameColor=s.frameColor;d.frameStyle=s.frameStyle||"none";d.caption=s.caption||"";d.selLayer=-1;
    peSyncAdjUI();stSetSlider("pe2_straight",d.straight);stSetSlider("pe2_kh",d.keystoneH);stSetSlider("pe2_kv",d.keystoneV);stSetSlider("pe2_framew",d.frameW);
    var fc=stEl("pe2FrameColor");if(fc)fc.value=d.frameColor;
    var cap=stEl("pe2Caption");if(cap)cap.value=d.caption;
    var cw=stEl("pe2CaptionWrap");if(cw)cw.hidden=d.frameStyle!=="polaroid";
    var fpb=stEl("pe2FramePresets");if(fpb)Array.prototype.forEach.call(fpb.querySelectorAll("[data-peframe]"),function(b){b.classList.toggle("on",b.getAttribute("data-peframe")===d.frameStyle);});
    peRenderLayers();peDraw();
  }
  function pePushHist(){
    d.hist=d.hist.slice(0,d.histI+1);d.hist.push(snap());if(d.hist.length>60)d.hist.shift();d.histI=d.hist.length-1;
  }
  d._push=pePushHist;
  function peUndo(){if(d.histI>0){d.histI--;restore(d.hist[d.histI]);}}
  function peRedo(){if(d.histI<d.hist.length-1){d.histI++;restore(d.hist[d.histI]);}}
  stEl("pe2Undo").addEventListener("click",peUndo);
  stEl("pe2Redo").addEventListener("click",peRedo);
  stEl("pe2Reset").addEventListener("click",function(){
    d.adj=peDefaultAdj();d.rot=0;d.flipH=false;d.flipV=false;d.straight=0;d.keystoneH=0;d.keystoneV=0;d.crop=null;d.ann=[];d.layers=[];d.frameW=0;d.frameStyle="none";d.caption="";d.selLayer=-1;
    peSyncAdjUI();stSetSlider("pe2_straight",0);stSetSlider("pe2_kh",0);stSetSlider("pe2_kv",0);stSetSlider("pe2_framew",0);
    var cap=stEl("pe2Caption");if(cap)cap.value="";var cw=stEl("pe2CaptionWrap");if(cw)cw.hidden=true;
    var fpb=stEl("pe2FramePresets");if(fpb)Array.prototype.forEach.call(fpb.querySelectorAll("[data-peframe]"),function(b){b.classList.toggle("on",b.getAttribute("data-peframe")==="none");});
    peRenderLayers();pePushHist();peDraw();
    stMsg("pe2Msg","All edits reset — sliders, crop, drawings, layers and frame are back to the original photo.",true);
  });
  /* Hold to compare + Space shortcut + Split compare toggle */
  var cmpOn=null,cmpOff=null;
  (function(){
    var btn=stEl("pe2Compare");
    cmpOn=function(e){
      if(e&&e.preventDefault)e.preventDefault();
      if(!d.img||d._cmp||d.splitOn)return;
      var t=document.createElement("canvas");t.width=cv.width;t.height=cv.height;
      t.getContext("2d").drawImage(cv,0,0);d._cmp=t;
      var dim=orientedDims(),sc=Math.min(cv.width/dim.w,cv.height/dim.h);
      var oc=drawOriented(sc);
      ctx.fillStyle="#efe6d4";ctx.fillRect(0,0,cv.width,cv.height);
      ctx.drawImage(oc,Math.round((cv.width-oc.width)/2),Math.round((cv.height-oc.height)/2));
      if(btn)btn.textContent="Showing original…";
    };
    cmpOff=function(){
      if(d._cmp){ctx.drawImage(d._cmp,0,0);d._cmp=null;}
      if(btn)btn.textContent="Hold to compare";
    };
    if(btn){
      btn.addEventListener("pointerdown",cmpOn);
      btn.addEventListener("pointerup",cmpOff);
      btn.addEventListener("pointerleave",cmpOff);
      btn.addEventListener("pointercancel",cmpOff);
    }
  })();
  function peUpdateSplit(){
    var wrap=stEl("pe2CompareWrap");
    if(!wrap)return;
    if(!d.splitOn||!d.img){
      wrap.hidden=true;if(stageEl)stageEl.hidden=false;return;
    }
    if(stageEl)stageEl.hidden=true;
    wrap.hidden=false;
    var dim=orientedDims(),sc=Math.min(1,1000/Math.max(dim.w,dim.h));
    var origC=drawOriented(sc),editC=renderAt(sc);
    var bUrl=origC.toDataURL("image/jpeg",0.9),aUrl=editC.toDataURL("image/jpeg",0.9);
    if(d.baApi&&wrap.firstChild)d.baApi.update(bUrl,aUrl,{beforeLabel:"Original",afterLabel:"Edited"});
    else if(typeof window.stBeforeAfter==="function")d.baApi=window.stBeforeAfter(wrap,bUrl,aUrl,{beforeLabel:"Original",afterLabel:"Edited"});
  }
  var splitBtn=stEl("pe2SplitToggle");
  if(splitBtn){
    splitBtn.addEventListener("click",function(){
      if(!d.img){stMsg("pe2Msg","Load a photo first to compare.",false);return;}
      d.splitOn=!d.splitOn;
      splitBtn.classList.toggle("on",d.splitOn);
      splitBtn.textContent=d.splitOn?"✕ Exit split compare":"◧ Split compare";
      peUpdateSplit();
    });
  }
  function onPeKeyDown(e){
    if(!activeTool||activeTool.id!=="photo-editor")return;
    var tag=e.target&&e.target.tagName;
    if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||e.target.isContentEditable)return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){
      e.preventDefault();if(e.shiftKey)peRedo();else peUndo();
    }else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="y"){
      e.preventDefault();peRedo();
    }else if(e.code==="Space"&&!e.repeat){
      e.preventDefault();if(cmpOn)cmpOn();
    }
  }
  function onPeKeyUp(e){
    if(e.code==="Space"&&d._cmp&&cmpOff){e.preventDefault();cmpOff();}
  }
  document.addEventListener("keydown",onPeKeyDown);
  document.addEventListener("keyup",onPeKeyUp);
  WIDGET.stops.push(function(){document.removeEventListener("keydown",onPeKeyDown);document.removeEventListener("keyup",onPeKeyUp);});
  /* ---- geometry / render pipeline ---- */
  function orientedDims(){
    var w=d.img.width,h=d.img.height;
    if(d.rot%2===1){var t=w;w=h;h=t;}
    var a=Math.abs(d.straight)*Math.PI/180;
    if(a>0.001){var nw=w*Math.cos(a)+h*Math.sin(a),nh=w*Math.sin(a)+h*Math.cos(a);w=Math.round(nw);h=Math.round(nh);}
    return {w:w,h:h};
  }
  function drawOriented(scale){
    var dim=orientedDims(),c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(dim.w*scale));c.height=Math.max(1,Math.round(dim.h*scale));
    var x=c.getContext("2d");
    x.translate(c.width/2,c.height/2);
    x.rotate((d.rot*90+d.straight)*Math.PI/180);
    x.scale((d.flipH?-1:1)*scale,(d.flipV?-1:1)*scale);
    if(d.rot%2===1)x.rotate(0); /* quarter turns already in the rotate above */
    x.drawImage(d.img,-d.img.width/2,-d.img.height/2);
    return c;
  }
  function applyAdjust(src,pxScale){
    var w=src.width,h=src.height,out=document.createElement("canvas");out.width=w;out.height=h;
    var x=out.getContext("2d"),a=d.adj;
    var f="brightness("+a.brightness+"%) contrast("+a.contrast+"%) saturate("+a.saturation+"%)"+(a.blur>0?" blur("+(a.blur*pxScale).toFixed(2)+"px)":"");
    try{x.filter=f;}catch(e){}
    x.drawImage(src,0,0);
    try{x.filter="none";}catch(e){}
    var need=a.exposure!==0||a.highlights!==0||a.shadows!==0||a.temperature!==0||a.tint!==0||a.vibrance!==0||a.sepia!==0||a.grain!==0;
    if(need){
      var id=x.getImageData(0,0,w,h),px=id.data;
      var eg=Math.pow(2,a.exposure),tr=1+a.temperature/100*0.28,tb=1-a.temperature/100*0.28,tg=1+a.tint/100*0.22;
      for(var i=0,n=px.length;i<n;i+=4){
        var r=px[i]*eg*tr,g=px[i+1]*eg,t2=px[i+2]*eg*tb;
        g*=tg;
        var lum=(0.2126*r+0.7152*g+0.0722*t2)/255;
        if(a.shadows!==0){var sf=(1-lum)*(1-lum)*a.shadows*0.9;r+=sf;g+=sf;t2+=sf;}
        if(a.highlights!==0){var hf=lum*lum*a.highlights*0.9;r+=hf;g+=hf;t2+=hf;}
        if(a.vibrance!==0){
          var mx=Math.max(r,g,t2),mn=Math.min(r,g,t2),sat=(mx-mn)/255;
          var k=a.vibrance/100*(1-sat)*0.9,avg=(r+g+t2)/3;
          r+=(r-avg)*k;g+=(g-avg)*k;t2+=(t2-avg)*k;
        }
        if(a.sepia!==0){
          var sr=0.393*r+0.769*g+0.189*t2,sg=0.349*r+0.686*g+0.168*t2,sb=0.272*r+0.534*g+0.131*t2,m=a.sepia/100;
          r+=(sr-r)*m;g+=(sg-g)*m;t2+=(sb-t2)*m;
        }
        if(a.grain!==0){
          var pxi=i/4,hash=((pxi*2654435761)>>>0)%1000/1000-0.5;
          var gn=hash*a.grain*0.55;r+=gn;g+=gn;t2+=gn;
        }
        px[i]=r<0?0:r>255?255:r;px[i+1]=g<0?0:g>255?255:g;px[i+2]=t2<0?0:t2>255?255:t2;
      }
      x.putImageData(id,0,0);
    }
    if(a.sharpness>0){
      var src2=x.getImageData(0,0,w,h),sp=src2.data,cp=new Uint8ClampedArray(sp),amt=a.sharpness/100*1.1;
      for(var yy=1;yy<h-1;yy++)for(var xx=1;xx<w-1;xx++){
        var o=(yy*w+xx)*4;
        for(var ch=0;ch<3;ch++){
          var v=cp[o+ch]*(1+4*amt)-amt*(cp[o-4+ch]+cp[o+4+ch]+cp[o-w*4+ch]+cp[o+w*4+ch]);
          sp[o+ch]=v<0?0:v>255?255:v;
        }
      }
      x.putImageData(src2,0,0);
    }
    if(a.vignette>0){
      var grd=x.createRadialGradient(w/2,h/2,Math.min(w,h)*0.36,w/2,h/2,Math.max(w,h)*0.72);
      grd.addColorStop(0,"rgba(0,0,0,0)");grd.addColorStop(1,"rgba(0,0,0,"+(a.vignette/100*0.55).toFixed(3)+")");
      x.fillStyle=grd;x.fillRect(0,0,w,h);
    }
    return out;
  }
  function drawAnnList(x,w,h,list){
    list.forEach(function(a){
      x.strokeStyle=a.color;x.fillStyle=a.color;x.lineWidth=Math.max(1,a.w*w);x.lineCap="round";x.lineJoin="round";
      if(a.type==="brush"||a.type==="eraser"){
        if(a.type==="eraser")x.globalCompositeOperation="destination-out";
        x.beginPath();
        a.pts.forEach(function(p,i){if(i===0)x.moveTo(p[0]*w,p[1]*h);else x.lineTo(p[0]*w,p[1]*h);});
        x.stroke();x.globalCompositeOperation="source-over";
      }else if(a.type==="rect"){x.strokeRect(a.x*w,a.y*h,(a.x2-a.x)*w,(a.y2-a.y)*h);}
      else if(a.type==="ellipse"){x.beginPath();x.ellipse((a.x+a.x2)/2*w,(a.y+a.y2)/2*h,Math.abs(a.x2-a.x)*w/2,Math.abs(a.y2-a.y)*h/2,0,0,7);x.stroke();}
      else if(a.type==="line"){x.beginPath();x.moveTo(a.x*w,a.y*h);x.lineTo(a.x2*w,a.y2*h);x.stroke();}
      else if(a.type==="arrow"){
        x.beginPath();x.moveTo(a.x*w,a.y*h);x.lineTo(a.x2*w,a.y2*h);x.stroke();
        var ang=Math.atan2((a.y2-a.y)*h,(a.x2-a.x)*w),hl=Math.max(10,a.w*w*3.2);
        x.beginPath();x.moveTo(a.x2*w,a.y2*h);x.lineTo(a.x2*w-hl*Math.cos(ang-0.42),a.y2*h-hl*Math.sin(ang-0.42));
        x.moveTo(a.x2*w,a.y2*h);x.lineTo(a.x2*w-hl*Math.cos(ang+0.42),a.y2*h-hl*Math.sin(ang+0.42));x.stroke();
      }else if(a.type==="text"){
        x.font="800 "+(a.size*h)+"px Inter, Arial, sans-serif";x.textBaseline="top";
        x.fillText(a.text,a.x*w,a.y*h);
      }
    });
  }
  function applyKeystone(src,kh,kv){
    if(!kh&&!kv)return src;
    var out=src;
    if(kh){
      var w=out.width,h=out.height,c=document.createElement("canvas");c.width=w;c.height=h;
      var x=c.getContext("2d"),t=kh/100,step=Math.max(1,Math.round(w/450));
      for(var px=0;px<w;px+=step){
        var u=px/w; /* 0..1 */
        var sc=1-(t>0?(1-u)*t*0.65:u*(-t)*0.65);
        var nh=Math.max(4,h*sc);
        x.drawImage(out,px,0,step,h,px,(h-nh)/2,step,nh);
      }
      out=c;
    }
    if(kv){
      var w2=out.width,h2=out.height,c2=document.createElement("canvas");c2.width=w2;c2.height=h2;
      var x2=c2.getContext("2d"),t2=kv/100,step2=Math.max(1,Math.round(h2/450));
      for(var py=0;py<h2;py+=step2){
        var v=py/h2;
        var sc2=1-(t2>0?(1-v)*t2*0.65:v*(-t2)*0.65);
        var nw=Math.max(4,w2*sc2);
        x2.drawImage(out,0,py,w2,step2,(w2-nw)/2,py,nw,step2);
      }
      out=c2;
    }
    return out;
  }
  function applyFramePreset(img){
    var st=d.frameStyle||"none";
    if(st==="none")return img;
    var w=img.width,h=img.height,base=Math.min(w,h);
    var c=document.createElement("canvas"),x;
    if(st==="white"||st==="dark"){
      var pad=Math.max(14,Math.round(base*0.06));
      c.width=w+pad*2;c.height=h+pad*2;x=c.getContext("2d");
      x.fillStyle=st==="white"?"#ffffff":"#1a1612";
      x.fillRect(0,0,c.width,c.height);
      if(st==="dark"){x.strokeStyle="rgba(255,255,255,0.18)";x.lineWidth=Math.max(1,Math.round(base*0.004));x.strokeRect(pad-2,pad-2,w+4,h+4);}
      x.drawImage(img,pad,pad);
      return c;
    }
    if(st==="polaroid"){
      var pSide=Math.max(16,Math.round(base*0.055)),pBot=Math.max(54,Math.round(base*0.2));
      c.width=w+pSide*2;c.height=h+pSide+pBot;x=c.getContext("2d");
      x.fillStyle="#fdfcf8";x.fillRect(0,0,c.width,c.height);
      x.strokeStyle="#e5dec9";x.lineWidth=Math.max(2,Math.round(base*0.005));x.strokeRect(1,1,c.width-2,c.height-2);
      x.drawImage(img,pSide,pSide);
      if(d.caption&&d.caption.trim()){
        x.fillStyle="#3a2c20";
        x.font="700 "+Math.max(15,Math.round(pBot*0.3))+"px 'Nunito', Inter, sans-serif";
        x.textAlign="center";x.textBaseline="middle";
        x.fillText(d.caption.trim(),c.width/2,pSide+h+pBot*0.52,c.width-pSide*2);
      }
      return c;
    }
    if(st==="shadow"){
      var sp=Math.max(20,Math.round(base*0.085)),rad=Math.max(10,Math.round(base*0.035));
      c.width=w+sp*2;c.height=h+sp*2;x=c.getContext("2d");
      x.fillStyle="#f7efe0";x.fillRect(0,0,c.width,c.height);
      x.save();
      x.shadowColor="rgba(20,12,4,0.34)";x.shadowBlur=sp*0.9;x.shadowOffsetY=sp*0.28;
      x.fillStyle="#fff";
      x.beginPath();x.moveTo(sp+rad,sp);x.arcTo(sp+w,sp,sp+w,sp+h,rad);x.arcTo(sp+w,sp+h,sp,sp+h,rad);x.arcTo(sp,sp+h,sp,sp,rad);x.arcTo(sp,sp,sp+w,sp,rad);x.closePath();
      x.fill();x.restore();
      x.save();
      x.beginPath();x.moveTo(sp+rad,sp);x.arcTo(sp+w,sp,sp+w,sp+h,rad);x.arcTo(sp+w,sp+h,sp,sp+h,rad);x.arcTo(sp,sp+h,sp,sp,rad);x.arcTo(sp,sp,sp+w,sp,rad);x.closePath();
      x.clip();x.drawImage(img,sp,sp);x.restore();
      return c;
    }
    return img;
  }
  function renderAt(scale){
    var orc=drawOriented(scale),od=orientedDims();
    var cx0=0,cy0=0,cw=orc.width,ch=orc.height;
    if(d.crop&&!d.cropMode){cx0=d.crop.x*orc.width;cy0=d.crop.y*orc.height;cw=d.crop.w*orc.width;ch=d.crop.h*orc.height;}
    var base=document.createElement("canvas");base.width=Math.max(1,Math.round(cw));base.height=Math.max(1,Math.round(ch));
    base.getContext("2d").drawImage(orc,cx0,cy0,cw,ch,0,0,base.width,base.height);
    if(d.keystoneH||d.keystoneV)base=applyKeystone(base,d.keystoneH,d.keystoneV);
    var pxScale=base.width/(od.w*(d.crop?d.crop.w:1));
    var img=applyAdjust(base,pxScale),w=img.width,h=img.height,x=img.getContext("2d");
    d.layers.forEach(function(L){
      if(L.vis===false)return;
      x.save();x.globalAlpha=L.opacity;
      var lw=L.scale*w,lh=lw*L.img.height/L.img.width;
      x.drawImage(L.img,L.x*w-lw/2,L.y*h-lh/2,lw,lh);x.restore();
    });
    if(d.ann.length){
      var ac=document.createElement("canvas");ac.width=w;ac.height=h;
      drawAnnList(ac.getContext("2d"),w,h,d.ann);
      if(d.draft)drawAnnList(ac.getContext("2d"),w,h,[d.draft]);
      x.drawImage(ac,0,0);
    }else if(d.draft){
      drawAnnList(x,w,h,[d.draft]);
    }
    if(d.frameW>0){
      var bw=d.frameW/1000*w;
      x.strokeStyle=d.frameColor;x.lineWidth=bw;x.strokeRect(bw/2,bw/2,w-bw,h-bw);
    }
    if(!d.cropMode&&d.frameStyle&&d.frameStyle!=="none"){
      img=applyFramePreset(img);
    }
    if(d.cropMode){
      var r=d.draftCrop||d.crop;
      x.save();x.strokeStyle="#f2517c";x.lineWidth=2.5;x.setLineDash([8,6]);
      if(r)x.strokeRect(r.x*w,r.y*h,r.w*w,r.h*h);
      x.restore();
    }
    return img;
  }
  function peDraw(){
    if(!d.img){pePlaceholder();return;}
    if(d.raf)return;
    d.raf=requestAnimationFrame(function(){
      d.raf=0;
      var dim=orientedDims(),cw2=d.crop?dim.w*d.crop.w:dim.w,ch2=d.crop?dim.h*d.crop.h:dim.h;
      var scale=Math.min(1,1152/Math.max(cw2,ch2));
      if(d.cropMode)scale=Math.min(1,1152/Math.max(dim.w,dim.h));
      var out=renderAt(scale);
      cv.width=out.width;cv.height=out.height;
      ctx.drawImage(out,0,0);
      applyZoom();
      if(d.splitOn)peUpdateSplit();
      var info=stEl("pe2Info");
      if(info)info.textContent=d.name+" · "+d.img.width+"×"+d.img.height+" → edited "+Math.round(cw2)+"×"+Math.round(ch2);
    });
  }
  d._draw=peDraw;
  function pePlaceholder(){
    cv.width=880;cv.height=560;ctx.fillStyle="#efe6d4";ctx.fillRect(0,0,880,560);
    ctx.fillStyle="#7d6c57";ctx.font="600 22px Inter, sans-serif";ctx.textAlign="center";
    ctx.fillText("Choose a photo to start editing",440,268);
    ctx.font="15px Inter, sans-serif";ctx.fillText("Adjustments, filters, drawing, layers — export at full resolution.",440,300);
  }
  pePlaceholder();
  /* ---- loading ---- */
  function loadFile(f){
    stLoadImage(f).then(function(im){
      d.img=im;d.name=f.name||"pasted photo";d.adj=peDefaultAdj();d.rot=0;d.flipH=false;d.flipV=false;d.straight=0;d.keystoneH=0;d.keystoneV=0;
      d.crop=null;d.ann=[];d.layers=[];d.frameW=0;d.frameStyle="none";d.caption="";d.hist=[];d.histI=-1;pePushHist();peSyncAdjUI();stSetSlider("pe2_kh",0);stSetSlider("pe2_kv",0);peRenderLayers();peDraw();
      stMsg("pe2Msg","Loaded "+d.name+" ("+im.width+"×"+im.height+"). The preview is lighter for speed — exports render at full resolution.",true);
    }).catch(function(e){stMsg("pe2Msg",e.message,false);});
  }
  stWireDropPaste(cv.parentNode,stEl("pe2File"),loadFile);
  if(typeof window.registerHandoffHandler==="function")window.registerHandoffHandler("photo-editor",loadFile);
  stEl("pe2Demo").addEventListener("click",function(){
    var c=document.createElement("canvas");c.width=1600;c.height=1200;var x=c.getContext("2d");
    var g=x.createLinearGradient(0,0,0,760);g.addColorStop(0,"#8ec9e8");g.addColorStop(1,"#fdebd5");x.fillStyle=g;x.fillRect(0,0,1600,760);
    x.fillStyle="#ffcf4d";x.beginPath();x.arc(1280,240,90,0,7);x.fill();
    x.fillStyle="#5b7a99";x.beginPath();x.moveTo(0,760);x.lineTo(420,380);x.lineTo(760,760);x.closePath();x.fill();
    x.fillStyle="#476481";x.beginPath();x.moveTo(420,760);x.lineTo(880,330);x.lineTo(1300,760);x.closePath();x.fill();
    x.fillStyle="#eef4f8";x.beginPath();x.moveTo(792,398);x.lineTo(880,330);x.lineTo(968,398);x.lineTo(916,382);x.lineTo(880,404);x.lineTo(844,382);x.closePath();x.fill();
    var g2=x.createLinearGradient(0,760,0,1200);g2.addColorStop(0,"#7fb2d9");g2.addColorStop(1,"#3d6a94");x.fillStyle=g2;x.fillRect(0,760,1600,440);
    x.fillStyle="rgba(255,255,255,.35)";for(var i=0;i<26;i++)x.fillRect((i*173)%1600,790+(i*67)%360,90,5);
    c.toBlob(function(b){loadFile(new File([b],"demo-landscape.png",{type:"image/png"}));});
  });
  /* ---- transform buttons ---- */
  stEl("pe2RotL").addEventListener("click",function(){d.rot=(d.rot+3)%4;pePushHist();peDraw();});
  stEl("pe2RotR").addEventListener("click",function(){d.rot=(d.rot+1)%4;pePushHist();peDraw();});
  stEl("pe2FlipH").addEventListener("click",function(){d.flipH=!d.flipH;pePushHist();peDraw();});
  stEl("pe2FlipV").addEventListener("click",function(){d.flipV=!d.flipV;pePushHist();peDraw();});
  stEl("pe2CropStart").addEventListener("click",function(){d.cropMode=true;d.draftCrop=d.crop?Object.assign({},d.crop):null;peDraw();stMsg("pe2Msg","Crop mode: drag on the photo to draw the crop box, then Apply crop.",true);});
  stEl("pe2CropApply").addEventListener("click",function(){
    if(d.draftCrop){d.crop=d.draftCrop;d.draftCrop=null;}
    d.cropMode=false;pePushHist();peDraw();stMsg("pe2Msg","Crop applied — it stays editable: Start crop again to adjust, or Clear crop to remove it.",true);
  });
  stEl("pe2CropClear").addEventListener("click",function(){d.crop=null;d.draftCrop=null;d.cropMode=false;pePushHist();peDraw();});
  stEl("pe2FrameColor").addEventListener("change",function(){d.frameColor=this.value;pePushHist();peDraw();});
  stEl("pe2ClearDraw").addEventListener("click",function(){d.ann=[];pePushHist();peDraw();});
  /* ---- layers UI ---- */
  function peRenderLayers(){
    var box=stEl("pe2Layers");if(!box)return;box.innerHTML="";
    if(!d.layers.length){box.innerHTML='<p class="st-note">No image layers yet — add one above.</p>';return;}
    d.layers.slice().reverse().forEach(function(L,ri){
      var idx=d.layers.length-1-ri;
      var row=document.createElement("div");row.className="st-layer"+(idx===d.selLayer?" on":"");
      var nm=document.createElement("b");nm.textContent=L.name;nm.style.cursor="pointer";
      nm.addEventListener("click",function(){d.selLayer=idx;peRenderLayers();});
      var op=document.createElement("input");op.type="range";op.min=10;op.max=100;op.value=Math.round(L.opacity*100);
      op.title="Opacity";op.addEventListener("input",function(){L.opacity=op.value/100;peDraw();});
      op.addEventListener("change",function(){pePushHist();});
      var sc=document.createElement("input");sc.type="range";sc.min=5;sc.max=150;sc.value=Math.round(L.scale*100);
      sc.title="Size";sc.addEventListener("input",function(){L.scale=sc.value/100;peDraw();});
      sc.addEventListener("change",function(){pePushHist();});
      function mkBtn(t,fn){var b=document.createElement("button");b.type="button";b.textContent=t;b.addEventListener("click",fn);return b;}
      row.appendChild(nm);row.appendChild(document.createTextNode("opacity"));row.appendChild(op);
      row.appendChild(document.createTextNode("size"));row.appendChild(sc);
      row.appendChild(mkBtn("↑",function(){if(idx<d.layers.length-1){var t=d.layers[idx];d.layers[idx]=d.layers[idx+1];d.layers[idx+1]=t;d.selLayer=idx+1;pePushHist();peRenderLayers();peDraw();}}));
      row.appendChild(mkBtn("↓",function(){if(idx>0){var t=d.layers[idx];d.layers[idx]=d.layers[idx-1];d.layers[idx-1]=t;d.selLayer=idx-1;pePushHist();peRenderLayers();peDraw();}}));
      row.appendChild(mkBtn(L.vis===false?"Show":"Hide",function(){L.vis=L.vis===false?true:false;pePushHist();peRenderLayers();peDraw();}));
      row.appendChild(mkBtn("✕",function(){d.layers.splice(idx,1);d.selLayer=-1;pePushHist();peRenderLayers();peDraw();}));
      box.appendChild(row);
    });
  }
  d._layersUI=peRenderLayers;
  var lf=stEl("pe2LayerFile");
  if(lf)lf.addEventListener("change",function(){
    if(!lf.files||!lf.files[0])return;var f=lf.files[0];lf.value="";
    stLoadImage(f).then(function(im){
      d.layers.push({img:im,x:0.5,y:0.5,scale:0.35,opacity:1,name:f.name||"layer",vis:true});
      d.selLayer=d.layers.length-1;pePushHist();peRenderLayers();peDraw();
      stMsg("pe2Msg","Layer added — use Draw & text → Move layer to drag it into place.",true);
    }).catch(function(e){stMsg("pe2Msg",e.message,false);});
  });
  /* ---- pointer interaction ---- */
  function posN(e){
    var p=stCanvasPos(e,cv);
    if(d.cropMode)return p;
    return p;
  }
  cv.addEventListener("pointerdown",function(e){
    if(!d.img)return;
    e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(err){}
    var p=posN(e);
    if(d.cropMode){
      if(d.draftCrop&&p.x>d.draftCrop.x&&p.x<d.draftCrop.x+d.draftCrop.w&&p.y>d.draftCrop.y&&p.y<d.draftCrop.y+d.draftCrop.h){
        d.drag={kind:"cropmove",dx:p.x-d.draftCrop.x,dy:p.y-d.draftCrop.y};
      }else{
        d.draftCrop={x:p.x,y:p.y,w:0.001,h:0.001};d.drag={kind:"cropnew",sx:p.x,sy:p.y};
      }
      return;
    }
    var col=stEl("pe2Color").value;
    if(d.tool==="move"){
      if(d.selLayer>=0&&d.layers[d.selLayer])d.drag={kind:"layer",dx:p.x-d.layers[d.selLayer].x,dy:p.y-d.layers[d.selLayer].y};
      return;
    }
    if(d.tool==="text"){
      var txt=(stEl("pe2Text").value||"Text").trim()||"Text";
      d.ann.push({type:"text",x:p.x,y:p.y,text:txt,size:d.txtSize/1000,color:col,w:0.004});
      pePushHist();peDraw();return;
    }
    if(d.tool==="brush"||d.tool==="eraser"){
      d.drag={kind:"stroke",ann:{type:d.tool,pts:[[p.x,p.y]],color:col,w:d.penW/1000}};
      d.draft=d.drag.ann;return;
    }
    d.drag={kind:"shape",sx:p.x,sy:p.y};
    d.draft={type:d.tool,x:p.x,y:p.y,x2:p.x,y2:p.y,color:col,w:d.penW/1000};
  });
  cv.addEventListener("pointermove",function(e){
    if(!d.drag||!d.img)return;
    var p=posN(e),dr=d.drag;
    if(dr.kind==="cropnew"){
      var asp=parseFloat(stEl("pe2Aspect").value)||0;
      var x0=Math.min(dr.sx,p.x),y0=Math.min(dr.sy,p.y),w=Math.abs(p.x-dr.sx),h=Math.abs(p.y-dr.sy);
      if(asp>0){h=w*(cv.width/cv.height)/asp; if(p.y<dr.sy)y0=dr.sy-h;}
      d.draftCrop={x:x0,y:y0,w:Math.max(0.01,w),h:Math.max(0.01,h)};peDraw();
    }else if(dr.kind==="cropmove"){
      d.draftCrop.x=Math.min(Math.max(0,p.x-dr.dx),1-d.draftCrop.w);
      d.draftCrop.y=Math.min(Math.max(0,p.y-dr.dy),1-d.draftCrop.h);peDraw();
    }else if(dr.kind==="layer"){
      var L=d.layers[d.selLayer];if(L){L.x=p.x-dr.dx;L.y=p.y-dr.dy;peDraw();}
    }else if(dr.kind==="stroke"){
      dr.ann.pts.push([p.x,p.y]);peDraw();
    }else if(dr.kind==="shape"){
      d.draft.x2=p.x;d.draft.y2=p.y;peDraw();
    }
  });
  function endDrag(){
    if(!d.drag)return;
    if(d.drag.kind==="stroke"||d.drag.kind==="shape"){if(d.draft){d.ann.push(d.draft);d.draft=null;pePushHist();}}
    if(d.drag.kind==="layer")pePushHist();
    d.drag=null;peDraw();
  }
  cv.addEventListener("pointerup",endDrag);
  cv.addEventListener("pointercancel",endDrag);
  /* ---- export ---- */
  stEl("pe2Export").addEventListener("click",function(){
    if(!d.img){stMsg("pe2Msg","Load a photo first.",false);return;}
    stMsg("pe2Msg","Rendering at full resolution…",true);
    setTimeout(function(){
      try{
        var out=renderAt(1);
        var fmt=stEl("pe2Fmt").value,q=parseFloat(stEl("pe2_quality").value)/100;
        out.toBlob(function(blob){
          if(!blob){stMsg("pe2Msg","This browser could not encode that image.",false);return;}
          var ext=fmt.split("/")[1];
          if(blob.type!==fmt){
            stMsg("pe2Msg","This browser cannot encode "+ext.toUpperCase()+" — exported as "+(blob.type.split("/")[1]||"png").toUpperCase()+" instead, at full resolution.",false);
            ext=(blob.type.split("/")[1]||"png");
          }else{
            stMsg("pe2Msg","Exported at full resolution: "+out.width+"×"+out.height+" · "+stFmtBytes(blob.size)+". Tap Download in the Download bar to save it.",true);
          }
          var outName=spConvName({name:d.name||"photo.jpg"},ext,"edited");
          dlBlob(blob,outName);
          spWidgetNext(stEl("pe2Msg"),blob,outName,(typeof SP2_NEXT!=="undefined"&&SP2_NEXT["photo-editor"])||[],
            function(){var fi=stEl("pe2File");if(fi)fi.click();},"Edit another photo");
        },fmt,q);
      }catch(err){stMsg("pe2Msg","Export failed: "+err.message,false);}
    },30);
  });
}
/* ================= SCREENSHOT STUDIO ================= */
var SS_PRESETS=[
  ["Aurora","mesh","#0f172a","#10b981","#6366f1","#38bdf8"],
  ["Sunset Mesh","mesh","#1e1b4b","#f97316","#ec4899","#facc15"],
  ["Midnight Glass","mesh","#090d16","#1e3a8a","#7c3aed","#0ea5e9"],
  ["Warm Sand","mesh","#f5e6d3","#fbbf24","#fb7185","#fde68a"],
  ["Peach","gradient","#fdebd5","#fbd9e8"],["Sunset","gradient","#ffd9a0","#f2517c"],
  ["Mint → sky","gradient","#e3f4e2","#d7ecfb"],["Ocean","gradient","#38bdf8","#1e3a8a"],
  ["Grape","gradient","#a78bfa","#f2517c"],["Charcoal","solid","#26221e","#26221e"],
  ["Paper","solid","#fff8ec","#fff8ec"],["Forest","gradient","#14532d","#86efac"]
];
function initShotStudio(){
  var d={img:null,name:"",marks:[],tool:"none",pad:12,radius:18,shadow:55,tiltX:0,tiltY:0,bgAngle:135,meshStops:["#0f172a","#10b981","#6366f1","#38bdf8"],draft:null,drag:null,map:null,raf:0};
  WIDGET.data.ss=d;
  var cv=stEl("ss2Canvas"),ctx=cv.getContext("2d");
  stSlider(stEl("ss2SceneSliders"),"ss2_pad","Padding",0,40,1,12,"%",function(v){d.pad=v;ssDraw();});
  stSlider(stEl("ss2SceneSliders"),"ss2_radius","Corner radius",0,80,1,18,"px",function(v){d.radius=v;ssDraw();});
  stSlider(stEl("ss2SceneSliders"),"ss2_shadow","Shadow strength",0,100,1,55,"",function(v){d.shadow=v;ssDraw();});
  stSlider(stEl("ss2SceneSliders"),"ss2_tiltx","3D tilt — vertical",-30,30,1,0,"°",function(v){d.tiltX=v;ssDraw();});
  stSlider(stEl("ss2SceneSliders"),"ss2_tilty","3D tilt — horizontal",-30,30,1,0,"°",function(v){d.tiltY=v;ssDraw();});
  stSlider(stEl("ss2SceneSliders"),"ss2_bgangle","Gradient angle",0,360,5,135,"°",function(v){d.bgAngle=v;ssDraw();});
  stSlider(stEl("ss2QualRow"),"ss2_quality","Export quality (WebP/JPEG)",10,100,1,92,"%",null);
  var presets=stEl("ss2Presets");
  SS_PRESETS.forEach(function(p){
    var b=document.createElement("button");b.type="button";b.className="st-preset";b.textContent=p[0];
    b.addEventListener("click",function(){
      Array.prototype.forEach.call(presets.children,function(x){x.classList.remove("on");});
      b.classList.add("on");
      stEl("ss2BgType").value=p[1];stEl("ss2Bg1").value=p[2];stEl("ss2Bg2").value=p[3];
      if(p[1]==="mesh")d.meshStops=[p[2],p[3],p[4]||p[3],p[5]||p[2]];
      ssDraw();
    });
    presets.appendChild(b);
  });
  ["ss2BgType","ss2Bg1","ss2Bg2","ss2Frame","ss2Theme","ss2Url","ss2Ratio"].forEach(function(id){
    var el=stEl(id);if(el){el.addEventListener("input",ssDraw);el.addEventListener("change",ssDraw);}
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-sstab]"),function(tab){
    tab.addEventListener("click",function(){
      Array.prototype.forEach.call(document.querySelectorAll("[data-sstab]"),function(t){t.classList.remove("on");});
      tab.classList.add("on");
      ["scene","mark","export"].forEach(function(k){var p=stEl("ss2Tab-"+k);if(p)p.hidden=k!==tab.getAttribute("data-sstab");});
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-sstool]"),function(b){
    b.addEventListener("click",function(){
      Array.prototype.forEach.call(document.querySelectorAll("[data-sstool]"),function(x){x.classList.remove("on");});
      b.classList.add("on");d.tool=b.getAttribute("data-sstool");
    });
  });
  function rr(x,px,py,w,h,r){x.beginPath();x.moveTo(px+r,py);x.arcTo(px+w,py,px+w,py+h,r);x.arcTo(px+w,py+h,px,py+h,r);x.arcTo(px,py+h,px,py,r);x.arcTo(px,py,px+w,py,r);x.closePath();}
  function buildShot(S){
    var im=d.img,iw=im.width*S,ih=im.height*S;
    var frame=stEl("ss2Frame").value,theme=stEl("ss2Theme").value;
    var dark=theme==="dark";
    var barBg=dark?"#2b2119":"#f4efe2",barInk=dark?"#e8dcc4":"#6b573f";
    var c=document.createElement("canvas"),x=c.getContext("2d");
    var rad=d.radius*S;
    if(frame==="browser"||frame==="mac"||frame==="win"){
      var barH=Math.round(46*S);
      c.width=Math.round(iw);c.height=Math.round(ih+barH);
      x.fillStyle=barBg;rr(x,0,0,c.width,barH+rad,rad);x.fill();x.fillRect(0,barH-2,c.width,4);
      var url=(stEl("ss2Url").value||"").replace(/^https?:\/\//,"");
      if(frame==="win"){
        x.fillStyle=barInk;x.font="600 "+Math.round(14*S)+"px Inter, sans-serif";x.textAlign="left";
        x.fillText(url||"Window",14*S,barH/2+5*S);
        x.font=Math.round(15*S)+"px Inter, sans-serif";x.textAlign="right";
        x.fillText("—   ▢   ✕",c.width-12*S,barH/2+5*S);
      }else{
        ["#f2517c","#ffcf4d","#3ecf6f"].forEach(function(col,i){x.fillStyle=col;x.beginPath();x.arc((20+i*22)*S,barH/2,6.5*S,0,7);x.fill();});
        if(frame==="browser"){
          x.fillStyle=dark?"#171008":"#ffffff";rr(x,92*S,8*S,Math.max(60,c.width-184*S),barH-16*S,8*S);x.fill();
          x.fillStyle=barInk;x.font="600 "+Math.round(13*S)+"px Inter, sans-serif";x.textAlign="center";
          if(url)x.fillText(url,c.width/2,barH/2+4.5*S);
        }else{
          x.fillStyle=barInk;x.font="600 "+Math.round(13*S)+"px Inter, sans-serif";x.textAlign="center";
          x.fillText(url||"Screenshot",c.width/2,barH/2+4.5*S);
        }
      }
      x.save();rr(x,0,barH,c.width,ih,0);x.clip();
      x.drawImage(im,0,barH,iw,ih);x.restore();
      /* round the outer corners on a fresh canvas */
      var c2=document.createElement("canvas");c2.width=c.width;c2.height=c.height;var x2=c2.getContext("2d");
      x2.save();rr(x2,0,0,c2.width,c2.height,rad);x2.clip();x2.drawImage(c,0,0);x2.restore();
      return c2;
    }
    if(frame==="phone"){
      var bz=Math.round(16*S);
      c.width=Math.round(iw+bz*2);c.height=Math.round(ih+bz*2+10*S);
      x.fillStyle="#14100b";rr(x,0,0,c.width,c.height,Math.round(44*S));x.fill();
      x.save();rr(x,bz,bz,iw,ih,Math.round(30*S));x.clip();x.drawImage(im,bz,bz,iw,ih);x.restore();
      x.fillStyle="#14100b";rr(x,c.width/2-52*S,bz+8*S,104*S,22*S,11*S);x.fill();
      return c;
    }
    if(frame==="laptop"){
      var lz=Math.round(18*S),baseH=Math.round(30*S);
      c.width=Math.round(iw+lz*2+70*S);c.height=Math.round(ih+lz*2+baseH);
      x.fillStyle="#1d150c";rr(x,35*S,0,c.width-70*S,ih+lz*2,Math.round(14*S));x.fill();
      x.save();rr(x,35*S+lz,lz,iw,ih,Math.round(6*S));x.clip();x.drawImage(im,35*S+lz,lz,iw,ih);x.restore();
      x.fillStyle="#2e2115";rr(x,0,c.height-baseH,c.width,baseH,Math.round(8*S));x.fill();
      x.fillStyle="#14100b";rr(x,c.width/2-70*S,c.height-baseH+4*S,140*S,9*S,4*S);x.fill();
      return c;
    }
    c.width=Math.round(iw);c.height=Math.round(ih);
    if(rad>0){x.save();rr(x,0,0,c.width,c.height,rad);x.clip();x.drawImage(im,0,0,iw,ih);x.restore();}
    else x.drawImage(im,0,0,iw,ih);
    return c;
  }
  function drawMarks(x,shot){
    var w=shot.width,h=shot.height;
    function one(m){
      x.strokeStyle=m.color;x.fillStyle=m.color;x.lineCap="round";x.lineJoin="round";
      if(m.type==="arrow"){
        x.lineWidth=Math.max(2,0.006*w);
        x.beginPath();x.moveTo(m.x*w,m.y*h);x.lineTo(m.x2*w,m.y2*h);x.stroke();
        var ang=Math.atan2((m.y2-m.y)*h,(m.x2-m.x)*w),hl=0.03*w;
        x.beginPath();x.moveTo(m.x2*w,m.y2*h);x.lineTo(m.x2*w-hl*Math.cos(ang-0.42),m.y2*h-hl*Math.sin(ang-0.42));
        x.moveTo(m.x2*w,m.y2*h);x.lineTo(m.x2*w-hl*Math.cos(ang+0.42),m.y2*h-hl*Math.sin(ang+0.42));x.stroke();
      }else if(m.type==="highlight"){
        x.save();x.globalAlpha=0.38;x.fillRect(m.x*w,m.y*h,(m.x2-m.x)*w,(m.y2-m.y)*h);x.restore();
        x.lineWidth=Math.max(1.5,0.003*w);x.strokeRect(m.x*w,m.y*h,(m.x2-m.x)*w,(m.y2-m.y)*h);
      }else if(m.type==="text"){
        x.font="800 "+(0.035*h)+"px Inter, Arial, sans-serif";x.textBaseline="top";x.fillText(m.text,m.x*w,m.y*h);
      }else if(m.type==="blur"||m.type==="pixelate"){
        var bx=m.x*w,by=m.y*h,bw=(m.x2-m.x)*w,bh=(m.y2-m.y)*h;
        if(bw<2||bh<2)return;
        var tmp=document.createElement("canvas");
        if(m.type==="blur"){tmp.width=Math.max(1,Math.round(bw/14));tmp.height=Math.max(1,Math.round(bh/14));}
        else{tmp.width=Math.max(1,Math.round(bw/12));tmp.height=Math.max(1,Math.round(bh/12));}
        var tx=tmp.getContext("2d");tx.imageSmoothingEnabled=true;
        tx.drawImage(shot,bx,by,bw,bh,0,0,tmp.width,tmp.height);
        x.save();x.imageSmoothingEnabled=m.type==="blur";x.beginPath();x.rect(bx,by,bw,bh);x.clip();
        x.drawImage(tmp,bx,by,bw,bh);x.restore();
      }
    }
    d.marks.forEach(one);
    if(d.draft)one(d.draft);
  }
  function warp(src,tiltYdeg,tiltXdeg,S){
    var out=src;
    function warpAxis(horizontal,deg){
      if(!deg)return;
      var w=out.width,h=out.height,c=document.createElement("canvas");c.width=w;c.height=h;
      var x=c.getContext("2d"),t=Math.sin(deg*Math.PI/180),cs=Math.cos(deg*Math.PI/180);
      var step=Math.max(1,Math.round(2*S));
      if(horizontal){
        for(var px=0;px<w;px+=step){
          var f=(px/w-0.5)*2;
          var nh=h*(1-Math.abs(t)*0.34*Math.abs(f));if(nh<4)nh=4;
          x.drawImage(out,px,0,step,h,px,(h-nh)/2,step,nh);
        }
      }else{
        for(var py=0;py<h;py+=step){
          var f2=(py/h-0.5)*2,nw=w*(1-Math.abs(t)*0.34*Math.abs(f2));
          x.drawImage(out,0,py,w,step,(w-nw)/2,py,nw,step);
        }
      }
      out=c;
    }
    warpAxis(true,tiltYdeg);
    warpAxis(false,tiltXdeg);
    return out;
  }
  function renderAt(S){
    var shot=buildShot(S);
    drawMarks(shot.getContext("2d"),shot);
    shot=warp(shot,d.tiltY,d.tiltX,S);
    var padPx=d.pad/100*Math.max(d.img.width,d.img.height)*S;
    var ratio=parseFloat(stEl("ss2Ratio").value)||0;
    var cw,ch,fit;
    if(!ratio){cw=shot.width+padPx*2;ch=shot.height+padPx*2;fit=1;}
    else{
      var availW=shot.width+padPx*2,availH=shot.height+padPx*2;
      if(availW/availH>ratio){ch=availH;cw=ch*ratio;}else{cw=availW;ch=cw/ratio;}
      fit=Math.min((cw-padPx*2)/shot.width,(ch-padPx*2)/shot.height);
    }
    var scene=document.createElement("canvas");scene.width=Math.max(2,Math.round(cw));scene.height=Math.max(2,Math.round(ch));
    var x=scene.getContext("2d");
    var bgType=stEl("ss2BgType").value;
    if(bgType==="solid"){x.fillStyle=stEl("ss2Bg1").value;x.fillRect(0,0,cw,ch);}
    else if(bgType==="mesh"){
      var ms=d.meshStops&&d.meshStops.length>=4?d.meshStops:[stEl("ss2Bg1").value,stEl("ss2Bg2").value,"#6366f1","#38bdf8"];
      x.fillStyle=ms[0];x.fillRect(0,0,cw,ch);
      var blobs=[
        [cw*0.18,ch*0.22,Math.max(cw,ch)*0.68,ms[1]],
        [cw*0.84,ch*0.28,Math.max(cw,ch)*0.64,ms[2]],
        [cw*0.52,ch*0.88,Math.max(cw,ch)*0.72,ms[3]]
      ];
      blobs.forEach(function(bl){
        var rg=x.createRadialGradient(bl[0],bl[1],0,bl[0],bl[1],bl[2]);
        rg.addColorStop(0,bl[3]);rg.addColorStop(1,"rgba(0,0,0,0)");
        x.save();x.globalAlpha=0.78;x.fillStyle=rg;x.fillRect(0,0,cw,ch);x.restore();
      });
    }else{
      var a=d.bgAngle*Math.PI/180,gx=Math.cos(a)*cw,gy=Math.sin(a)*ch;
      var g=x.createLinearGradient(cw/2-gx/2,ch/2-gy/2,cw/2+gx/2,ch/2+gy/2);
      g.addColorStop(0,stEl("ss2Bg1").value);g.addColorStop(1,stEl("ss2Bg2").value);
      x.fillStyle=g;x.fillRect(0,0,cw,ch);
    }
    var dw=shot.width*fit,dh=shot.height*fit,ox=(cw-dw)/2,oy=(ch-dh)/2;
    x.save();
    if(d.shadow>0){x.shadowColor="rgba(20,12,4,0.45)";x.shadowBlur=d.shadow*0.9*S;x.shadowOffsetY=d.shadow*0.32*S;}
    x.drawImage(shot,ox,oy,dw,dh);
    x.restore();
    d.map={ox:ox/cw,oy:oy/ch,sw:dw/cw,sh:dh/ch,shotW:shot.width,shotH:shot.height};
    return scene;
  }
  function ssDraw(){
    if(!d.img){ssPlaceholder();return;}
    if(d.raf)return;
    d.raf=requestAnimationFrame(function(){
      d.raf=0;
      var S=Math.min(1,1152/Math.max(d.img.width,d.img.height));
      var out=renderAt(S);
      if(out.width>1400){var s2=1400/out.width;var t=document.createElement("canvas");t.width=1400;t.height=Math.round(out.height*s2);t.getContext("2d").drawImage(out,0,0,t.width,t.height);out=t;}
      cv.width=out.width;cv.height=out.height;ctx.drawImage(out,0,0);
      var info=stEl("ss2Info");if(info)info.textContent=d.name+" · "+d.img.width+"×"+d.img.height+" · framed export renders at full size";
    });
  }
  d._draw=ssDraw;
  function ssPlaceholder(){
    cv.width=880;cv.height=600;ctx.fillStyle="#efe6d4";ctx.fillRect(0,0,880,600);
    ctx.fillStyle="#7d6c57";ctx.font="600 22px Inter, sans-serif";ctx.textAlign="center";
    ctx.fillText("Choose a screenshot to frame it",440,288);
    ctx.font="15px Inter, sans-serif";ctx.fillText("Backdrop, frame, tilt and marks update live.",440,320);
  }
  ssPlaceholder();
  function loadFile(f){
    stLoadImage(f).then(function(im){
      d.img=im;d.name=f.name||"pasted screenshot";d.marks=[];ssDraw();
      stMsg("ss2Msg","Loaded "+d.name+" ("+im.width+"×"+im.height+").",true);
    }).catch(function(e){stMsg("ss2Msg",e.message,false);});
  }
  stWireDropPaste(cv.parentNode,stEl("ss2File"),loadFile);
  if(typeof window.registerHandoffHandler==="function")window.registerHandoffHandler("screenshot-studio",loadFile);
  stEl("ss2Demo").addEventListener("click",function(){
    var c=document.createElement("canvas");c.width=1280;c.height=800;var x=c.getContext("2d");
    x.fillStyle="#ffffff";x.fillRect(0,0,1280,800);
    x.fillStyle="#26190e";x.fillRect(0,0,1280,64);
    x.fillStyle="#fff8ec";x.font="700 22px Inter, sans-serif";x.fillText("Acme Analytics",28,40);
    x.fillStyle="#f4efe2";x.fillRect(0,64,300,736);
    ["Overview","Pipelines","Costs","Quality","Alerts"].forEach(function(t,i){x.fillStyle=i===1?"#f2517c":"#7d6c57";x.font="600 19px Inter, sans-serif";x.fillText(t,28,120+i*52);});
    x.fillStyle="#26190e";x.font="800 30px Inter, sans-serif";x.fillText("Nightly pipeline runs",340,124);
    var cols=["#3ecf6f","#4f8ef7","#fb8b24","#f2517c","#0e7a5f","#ffcf4d","#7d6c57"];
    cols.forEach(function(col,i){var h=120+((i*67)%260);x.fillStyle=col;x.fillRect(360+i*124,640-h,74,h);});
    x.strokeStyle="#d8cbb2";x.beginPath();x.moveTo(340,640);x.lineTo(1220,640);x.stroke();
    x.fillStyle="#7d6c57";x.font="15px Inter, sans-serif";x.fillText("Runs per day — last 7 days",360,690);
    c.toBlob(function(b){loadFile(new File([b],"demo-dashboard.png",{type:"image/png"}));});
  });
  stEl("ss2Undo").addEventListener("click",function(){d.marks.pop();ssDraw();});
  stEl("ss2ClearMarks").addEventListener("click",function(){d.marks=[];ssDraw();});
  function toShot(e){
    if(!d.map)return null;
    var p=stCanvasPos(e,cv);
    return {x:(p.x-d.map.ox)/d.map.sw,y:(p.y-d.map.oy)/d.map.sh};
  }
  cv.addEventListener("pointerdown",function(e){
    if(!d.img||d.tool==="none")return;
    var p=toShot(e);if(!p)return;
    e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(err){}
    var col=stEl("ss2Color").value;
    if(d.tool==="text"){
      var txt=(stEl("ss2Text").value||"Text").trim()||"Text";
      d.marks.push({type:"text",x:p.x,y:p.y,text:txt,color:col});ssDraw();return;
    }
    d.drag={sx:p.x,sy:p.y};
    d.draft={type:d.tool,x:p.x,y:p.y,x2:p.x,y2:p.y,color:col};
  });
  cv.addEventListener("pointermove",function(e){
    if(!d.drag)return;var p=toShot(e);if(!p)return;
    d.draft.x2=p.x;d.draft.y2=p.y;ssDraw();
  });
  function endDrag(){if(d.drag&&d.draft){d.marks.push(d.draft);d.draft=null;d.drag=null;ssDraw();}}
  cv.addEventListener("pointerup",endDrag);
  cv.addEventListener("pointercancel",endDrag);
  stEl("ss2Export").addEventListener("click",function(){
    if(!d.img){stMsg("ss2Msg","Load a screenshot first.",false);return;}
    stMsg("ss2Msg","Rendering at full resolution…",true);
    setTimeout(function(){
      try{
        var out=renderAt(1),fmt=stEl("ss2Fmt").value,q=parseFloat(stEl("ss2_quality").value)/100;
        out.toBlob(function(blob){
          if(!blob){stMsg("ss2Msg","This browser could not encode that image.",false);return;}
          var ext=(blob.type.split("/")[1]||"png");
          var outName=spConvName({name:d.name||"screenshot.png"},ext,"framed");
          stMsg("ss2Msg","Exported "+outName+": "+out.width+"×"+out.height+" · "+stFmtBytes(blob.size)+". Tap Download in the Download bar to save it.",true);
          dlBlob(blob,outName);
          spWidgetNext(stEl("ss2Msg"),blob,outName,(typeof SP2_NEXT!=="undefined"&&SP2_NEXT["screenshot-studio"])||[],
            function(){var fi=stEl("ss2File");if(fi)fi.click();},"Frame another screenshot");
        },fmt,q);
      }catch(err){stMsg("ss2Msg","Export failed: "+err.message,false);}
    },30);
  });
  var cpBtn=stEl("ss2CopyPng");
  if(cpBtn){
    cpBtn.addEventListener("click",function(){
      if(!d.img){stMsg("ss2Msg","Load a screenshot first.",false);return;}
      stMsg("ss2Msg","Preparing PNG for clipboard…",true);
      setTimeout(function(){
        try{
          var out=renderAt(1);
          out.toBlob(function(blob){
            if(!blob){stMsg("ss2Msg","Could not encode PNG.",false);return;}
            if(navigator.clipboard&&navigator.clipboard.write&&typeof ClipboardItem!=="undefined"){
              navigator.clipboard.write([new ClipboardItem({"image/png":blob})]).then(function(){
                stMsg("ss2Msg","Copied PNG ("+out.width+"×"+out.height+") to clipboard!",true);
                if(typeof toast==="function")toast("Screenshot copied to clipboard!");
              },function(){
                stMsg("ss2Msg","Clipboard blocked by browser — staged in Download bar instead.",false);
                dlBlob(blob,spConvName({name:d.name||"screenshot.png"},"png","framed"));
              });
            }else{
              stMsg("ss2Msg","Clipboard image copy isn’t available here — staged in Download bar.",false);
              dlBlob(blob,spConvName({name:d.name||"screenshot.png"},"png","framed"));
            }
          },"image/png");
        }catch(err){stMsg("ss2Msg","Copy failed: "+err.message,false);}
      },20);
    });
  }
}
/* ================= PDF STUDIO ================= */
function initPdfStudio(){
  var d={pages:[],sources:[],sel:{},editIdx:0,redactIdx:0,tab:"organize",tool:"text",zoom:"fit",orgZoom:172,sigImg:null,stampImg:null,draft:null,drag:null,rDrag:null,rDraft:null,textBlocks:[],selTextBlock:null,lastBaseCanvas:null,formFields:[],uid:1,saveTimer:null,selAnn:-1,hist:{},fieldIdx:-1,redactColour:"#000000",sigInitials:false};
  WIDGET.data.ps=d;
  if(typeof pdfjsLib!=="undefined")pdfjsLib.GlobalWorkerOptions.workerSrc="/assets/vendor/pdf.worker.min.js"+(window.__SPV?"?v="+window.__SPV:"");
  stSlider(stEl("psAnnSliders"),"ps_linew","Line width",1,20,1,4,"",function(v){d.lineW=v;});
  stSlider(stEl("psAnnSliders"),"ps_fontsz","Text size",10,64,1,22,"",function(v){d.fontSz=v;});
  stSlider(stEl("psAnnSliders"),"ps_stampw","Stamp / signature width",8,70,1,28,"%",function(v){d.stampW=v;});
  stSlider(stEl("psWmSliders"),"ps_wmsize","Watermark size",10,140,2,54,"pt",function(v){d.wmSize=v;});
  stSlider(stEl("psWmSliders"),"ps_wmangle","Watermark angle",-60,60,1,-32,"°",function(v){d.wmAngle=v;});
  stSlider(stEl("psWmSliders"),"ps_wmop","Watermark opacity",5,100,5,28,"%",function(v){d.wmOp=v;});
  d.lineW=4;d.fontSz=22;d.stampW=28;d.wmSize=54;d.wmAngle=-32;d.wmOp=28;
  function msg(t,ok){stMsg("psMsg",t,ok);}
  /* ---- Batch B2: per-page undo/redo history for annotations ---- */
  function histFor(pg){if(!d.hist[pg.id])d.hist[pg.id]={undo:[],redo:[]};return d.hist[pg.id];}
  function snapAnn(pg){
    var imgs={};(pg.ann||[]).forEach(function(a,i){if(a.img)imgs[i]=a.img;});
    return {list:SPB2.snapshot(pg.ann||[]),imgs:imgs};
  }
  function restoreAnn(pg,snap){
    pg.ann=snap.list.map(function(a,i){var c=Object.assign({},a);if(snap.imgs[i])c.img=snap.imgs[i];return c;});
    d.selAnn=-1;syncSelBtn();
  }
  function pushHist(pg){
    if(!pg)return;var h=histFor(pg);h.undo.push(snapAnn(pg));
    if(h.undo.length>60)h.undo.shift();h.redo=[];
  }
  function syncSelBtn(){var b=stEl("psDeleteSel");if(b)b.disabled=!(d.selAnn>=0);}

  /* ---- IndexedDB crash-recovery autosave (stackpile_drafts) ---- */
  function idbOpen(){
    return new Promise(function(res,rej){
      if(!window.indexedDB){rej(new Error("no-idb"));return;}
      var req=indexedDB.open("stackpile_drafts",1);
      req.onupgradeneeded=function(){
        var db=req.result;
        if(!db.objectStoreNames.contains("drafts"))db.createObjectStore("drafts");
      };
      req.onsuccess=function(){res(req.result);};
      req.onerror=function(){rej(req.error);};
    });
  }
  function idbPut(val){
    return idbOpen().then(function(db){
      return new Promise(function(res,rej){
        var tx=db.transaction("drafts","readwrite");
        tx.objectStore("drafts").put(val,"pdf-studio");
        tx.oncomplete=function(){db.close();res();};
        tx.onerror=function(){db.close();rej(tx.error);};
      });
    }).catch(function(){});
  }
  function idbGet(){
    return idbOpen().then(function(db){
      return new Promise(function(res,rej){
        var tx=db.transaction("drafts","readonly");
        var r=tx.objectStore("drafts").get("pdf-studio");
        r.onsuccess=function(){db.close();res(r.result||null);};
        r.onerror=function(){db.close();rej(r.error);};
      });
    }).catch(function(){return null;});
  }
  function idbClear(){
    return idbOpen().then(function(db){
      return new Promise(function(res){
        var tx=db.transaction("drafts","readwrite");
        tx.objectStore("drafts").delete("pdf-studio");
        tx.oncomplete=function(){db.close();res();};
        tx.onerror=function(){db.close();res();};
      });
    }).catch(function(){});
  }
  function scheduleSave(){
    if(d.saveTimer)clearTimeout(d.saveTimer);
    if(!d.pages.length){idbClear();return;}
    d.saveTimer=setTimeout(function(){
      try{
        var serPages=d.pages.map(function(pg){
          var imgData=null;
          if(pg.kind==="img"&&pg.img){
            var c=document.createElement("canvas");var sc=Math.min(1,1200/Math.max(pg.img.width,pg.img.height));
            c.width=Math.round(pg.img.width*sc);c.height=Math.round(pg.img.height*sc);
            c.getContext("2d").drawImage(pg.img,0,0,c.width,c.height);
            imgData=c.toDataURL("image/png");
          }
          var serAnn=(pg.ann||[]).filter(function(a){return a.type!=="image";}).map(function(a){return Object.assign({},a);});
          return {id:pg.id,kind:pg.kind,sid:pg.sid,pageIdx:pg.pageIdx,w:pg.w,h:pg.h,rot:pg.rot,ann:serAnn,redactions:(pg.redactions||[]).slice(),label:pg.label,imgData:imgData};
        });
        var payload={
          savedAt:Date.now(),
          sources:d.sources.map(function(s){return {name:s.name,bytes:s.bytes};}),
          pages:serPages,
          formFields:d.formFields.map(function(f){return Object.assign({},f);})
        };
        idbPut(payload);
      }catch(e){}
    },900);
  }
  WIDGET.stops.push(function(){if(d.saveTimer)clearTimeout(d.saveTimer);});

  function libDoc(sid){
    var s=d.sources[sid];
    if(!s.libDoc)s.libDoc=(typeof loadPdfDocSafe==="function")?loadPdfDocSafe(s.bytes.slice(0)):PDFLib.PDFDocument.load(s.bytes.slice(0),{ignoreEncryption:true});
    return s.libDoc;
  }
  function jsDoc(sid){
    var s=d.sources[sid];
    if(!s.jsDoc)s.jsDoc=pdfjsLib.getDocument({data:s.bytes.slice(0)}).promise;
    return s.jsDoc;
  }
  function rotateBitmap(src,rot){
    if(!rot)return src;
    var c=document.createElement("canvas");
    if(rot===90||rot===270){c.width=src.height;c.height=src.width;}else{c.width=src.width;c.height=src.height;}
    var x=c.getContext("2d");
    x.translate(c.width/2,c.height/2);x.rotate(rot*Math.PI/180);x.drawImage(src,-src.width/2,-src.height/2);
    return c;
  }
  function thumbFor(pg){
    if(pg.kind==="blank"){
      var c=document.createElement("canvas");c.width=150;c.height=Math.round(150*pg.h/pg.w);
      var x=c.getContext("2d");x.fillStyle="#ffffff";x.fillRect(0,0,c.width,c.height);
      x.strokeStyle="#d8cbb2";x.strokeRect(1,1,c.width-2,c.height-2);
      x.fillStyle="#7d6c57";x.font="600 13px Inter, sans-serif";x.textAlign="center";x.fillText("Blank page",c.width/2,c.height/2);
      return Promise.resolve(c.toDataURL("image/png"));
    }
    if(pg.kind==="img"){
      var sc=Math.min(1,300/pg.img.width);
      var c2=document.createElement("canvas");c2.width=Math.round(pg.img.width*sc);c2.height=Math.round(pg.img.height*sc);
      c2.getContext("2d").drawImage(pg.img,0,0,c2.width,c2.height);
      return Promise.resolve(rotateBitmap(c2,pg.rot).toDataURL("image/png"));
    }
    return jsDoc(pg.sid).then(function(doc){return doc.getPage(pg.pageIdx+1);}).then(function(page){
      var vp=page.getViewport({scale:1});
      var sc2=Math.min(1,300/vp.width);
      var vp2=page.getViewport({scale:sc2});
      var c3=document.createElement("canvas");c3.width=Math.round(vp2.width);c3.height=Math.round(vp2.height);
      return page.render({canvasContext:c3.getContext("2d"),viewport:vp2}).promise.then(function(){
        return rotateBitmap(c3,pg.rot).toDataURL("image/png");
      });
    }).catch(function(){return "";});
  }

  /* ---- AcroForm detection & rendering ---- */
  function renderFormFields(){
    var orgBox=stEl("psFormOrgBox"),orgList=stEl("psFormFields"),cntEl=stEl("psFormCount");
    var edBox=stEl("psFormEdBox"),edList=stEl("psFormFieldsEd");
    var has=d.formFields.length>0;
    if(orgBox)orgBox.hidden=!has;
    if(edBox)edBox.hidden=!has;
    if(cntEl)cntEl.textContent=String(d.formFields.length);
    if(!has)return;
    function fillInto(container){
      if(!container)return;
      container.innerHTML="";
      d.formFields.forEach(function(ff,idx){
        var row=document.createElement("div");row.className="ps-form-field";row.setAttribute("data-field-idx",idx);
        if(ff.kind==="signature"){
          var sl=document.createElement("span");sl.className="st-note";
          sl.textContent=ff.name+" - signature field: place your signature over it with the Signature tool.";
          row.appendChild(sl);container.appendChild(row);return;
        }
        if(ff.kind==="check"){
          var lb=document.createElement("label");lb.className="check";lb.style.padding="2px 0";
          var cb=document.createElement("input");cb.type="checkbox";cb.checked=!!ff.value;
          cb.addEventListener("change",function(){ff.value=cb.checked;ff.dirty=true;syncFormPeer(container,idx,ff.value);scheduleSave();});
          lb.appendChild(cb);lb.appendChild(document.createTextNode(" "+ff.name));
          row.appendChild(lb);
        }else if(ff.kind==="dropdown"&&ff.options&&ff.options.length){
          var lb2=document.createElement("label");lb2.textContent=ff.name;
          var sel=document.createElement("select");
          ff.options.forEach(function(o){var op=document.createElement("option");op.value=o;op.textContent=o;if(o===ff.value)op.selected=true;sel.appendChild(op);});
          sel.addEventListener("change",function(){ff.value=sel.value;ff.dirty=true;syncFormPeer(container,idx,ff.value);scheduleSave();});
          row.appendChild(lb2);row.appendChild(sel);
        }else{
          var lb3=document.createElement("label");lb3.textContent=ff.name;
          var inp=document.createElement("input");inp.type="text";inp.value=ff.value||"";inp.placeholder="Enter "+ff.name;
          inp.addEventListener("input",function(){ff.value=inp.value;ff.dirty=true;syncFormPeer(container,idx,ff.value);scheduleSave();});
          row.appendChild(lb3);row.appendChild(inp);
        }
        var ctrl=row.querySelector("input,select");
        if(ctrl)ctrl.addEventListener("focus",function(){d.fieldIdx=idx;updateFieldPos();drawEditor();});
        container.appendChild(row);
      });
    }
    function syncFormPeer(srcContainer,idx,val){
      var peer=(srcContainer===orgList)?edList:orgList;
      if(!peer||!peer.children[idx])return;
      var ctrl=peer.children[idx].querySelector("input,select");
      if(!ctrl)return;
      if(ctrl.type==="checkbox")ctrl.checked=!!val;
      else ctrl.value=val||"";
    }
    fillInto(orgList);
    fillInto(edList);
  }
  function updateFieldPos(){
    var el=stEl("psFieldPos");if(!el)return;
    el.textContent=d.formFields.length?("Field "+(Math.max(0,d.fieldIdx)+1)+" of "+d.formFields.length):"";
  }
  function gotoField(idx){
    if(!d.formFields.length)return;
    d.fieldIdx=idx;updateFieldPos();
    var ff=d.formFields[idx];
    if(ff&&ff.sid!==undefined&&ff.pageIdx!==undefined){
      var pi=d.pages.findIndex(function(pg){return pg.kind==="pdf"&&pg.sid===ff.sid&&pg.pageIdx===ff.pageIdx;});
      if(pi>=0&&pi!==d.editIdx)d.editIdx=pi;
    }
    drawEditor();
    var list=stEl("psFormFieldsEd");
    if(list&&list.children[idx]){
      var ctrl=list.children[idx].querySelector("input,select");
      if(ctrl)ctrl.focus();else list.children[idx].scrollIntoView({block:"nearest"});
    }
  }
  if(stEl("psFieldNext"))stEl("psFieldNext").addEventListener("click",function(){gotoField(SPB2.fieldNav(d.fieldIdx,d.formFields.length,1));});
  if(stEl("psFieldPrev"))stEl("psFieldPrev").addEventListener("click",function(){gotoField(SPB2.fieldNav(d.fieldIdx,d.formFields.length,-1));});
  function scanFormFields(sid){
    return libDoc(sid).then(function(doc){
      try{
        var form=doc.getForm();
        var fields=form.getFields();
        if(!fields||!fields.length)return;
        fields.forEach(function(f){
          var nm=f.getName();
          var ctor=f.constructor&&f.constructor.name||"";
          var kind="text",val="",opts=[];
          if(typeof f.isChecked==="function"||/CheckBox/i.test(ctor)){
            kind="check";try{val=!!f.isChecked();}catch(e){}
          }else if(typeof f.getOptions==="function"||/Dropdown|OptionList/i.test(ctor)){
            kind="dropdown";try{opts=f.getOptions()||[];var sel=f.getSelected();val=Array.isArray(sel)?(sel[0]||""):(sel||"");}catch(e){}
          }else if(/Signature/i.test(ctor)){
            kind="signature";
          }else if(typeof f.getText==="function"||/TextField/i.test(ctor)){
            kind="text";try{val=f.getText()||"";}catch(e){}
          }else return;
          var ff2={sid:sid,name:nm,kind:kind,value:val,options:opts,dirty:false};
          try{
            var widgets=f.acroField&&f.acroField.getWidgets?f.acroField.getWidgets():[];
            if(widgets.length){
              var w0=widgets[0],rect=w0.getRectangle(),pages0=doc.getPages();
              for(var pi2=0;pi2<pages0.length;pi2++){
                if(w0.P&&pages0[pi2].ref===w0.P()){
                  var sz0=pages0[pi2].getSize();
                  ff2.pageIdx=pi2;
                  ff2.rect={x:rect.x/sz0.width,y:1-(rect.y+rect.height)/sz0.height,x2:(rect.x+rect.width)/sz0.width,y2:1-rect.y/sz0.height};
                  break;
                }
              }
            }
          }catch(e2){}
          d.formFields.push(ff2);
        });
        renderFormFields();
      }catch(e){}
    }).catch(function(){});
  }

  /* ---- Tabs ---- */
  function setTab(tab){
    d.tab=tab;
    Array.prototype.forEach.call(document.querySelectorAll("[data-pstab]"),function(b){
      b.classList.toggle("on",b.getAttribute("data-pstab")===tab);
    });
    ["organize","edit","redact"].forEach(function(k){
      var el=stEl("psTab-"+k);if(el)el.hidden=(k!==tab);
    });
    if(tab==="edit"){
      if(d.editIdx<0||d.editIdx>=d.pages.length)d.editIdx=0;
      drawEditor();
    }else if(tab==="redact"){
      if(d.redactIdx<0||d.redactIdx>=d.pages.length)d.redactIdx=0;
      drawRedact();
    }else{
      renderGrid();
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-pstab]"),function(b){
    b.addEventListener("click",function(){setTab(b.getAttribute("data-pstab"));});
  });

  function renderGrid(){
    var box=stEl("psPages");if(!box)return;box.innerHTML="";
    box.style.gridTemplateColumns="repeat(auto-fill,minmax("+(d.orgZoom||172)+"px,1fr))";
    var ozp=stEl("psOrgZoomPct");if(ozp)ozp.textContent=Math.round((d.orgZoom||172)/172*100)+"%";
    var rCount=d.pages.reduce(function(a,p){return a+(p.redactions?p.redactions.length:0);},0);
    stEl("psInfo").textContent=d.pages.length?(d.pages.length+" page(s)"+(rCount?" · "+rCount+" redaction(s)":"")+(d.formFields.length?" · "+d.formFields.length+" form field(s)":"")):"No pages yet — add a PDF or click Try a demo PDF.";
    var psDl=stEl("psDownload");if(psDl){psDl.disabled=!d.pages.length;psDl.title=d.pages.length?"Download the finished PDF":"Add at least one page first";}
    d.pages.forEach(function(pg,i){
      var card=document.createElement("div");card.className="st-page"+(d.sel[pg.id]?" sel":"");
      card.draggable=true;card.tabIndex=0;card.setAttribute("data-pg",i);
      var im=document.createElement("img");im.alt="Page "+(i+1);im.draggable=false;im.style.maxWidth="100%";im.style.border="1px solid var(--line)";im.style.borderRadius="4px";im.style.background="#fff";im.style.webkitUserDrag="none";
      thumbFor(pg).then(function(u){if(u)im.src=u;});
      var n=document.createElement("div");n.className="pg-n";
      var badges=[];
      if(pg.rot)badges.push(pg.rot+"°");
      if(pg.ann&&pg.ann.length)badges.push(pg.ann.length+" mark"+(pg.ann.length>1?"s":""));
      if(pg.redactions&&pg.redactions.length)badges.push("■ "+pg.redactions.length+" redact");
      var nNum=document.createElement("span");nNum.className="pg-num";nNum.textContent="Page "+(i+1)+(badges.length?" · "+badges.join(" · "):"");
      var nSrc=document.createElement("span");nSrc.className="pg-src";nSrc.textContent=pg.label;nSrc.title=pg.label;
      n.appendChild(nNum);n.appendChild(nSrc);
      var bar=document.createElement("div");bar.className="pg-bar";
      function btn(t,title,fn,cls){var b=document.createElement("button");b.type="button";b.textContent=t;b.title=title;if(cls)b.className=cls;b.setAttribute("aria-label",title);b.addEventListener("click",function(e){e.stopPropagation();fn();});return b;}
      var selLab=document.createElement("label");selLab.className="pg-sel";
      var chk=document.createElement("input");chk.type="checkbox";chk.checked=!!d.sel[pg.id];
      chk.setAttribute("aria-label","Select page "+(i+1)+" for extract");
      chk.addEventListener("change",function(){d.sel[pg.id]=chk.checked;card.classList.toggle("sel",chk.checked);});
      chk.addEventListener("click",function(e){e.stopPropagation();});
      selLab.appendChild(chk);selLab.appendChild(document.createTextNode("Select for extract"));
      bar.appendChild(selLab);
      bar.appendChild(btn("✎ Edit / Annotate","Open page in Edit & Annotate",function(){d.editIdx=i;setTab("edit");},"pg-annotate"));
      bar.appendChild(btn("⟳ Rotate","Rotate 90°",function(){pg.rot=(pg.rot+90)%360;scheduleSave();renderGrid();}));
      bar.appendChild(btn("⧉ Duplicate","Duplicate this page",function(){
        var cp=Object.assign({},pg);cp.id=d.uid++;cp.ann=JSON.parse(JSON.stringify(pg.ann||[]));cp.redactions=JSON.parse(JSON.stringify(pg.redactions||[]));
        d.pages.splice(i+1,0,cp);scheduleSave();renderGrid();
      }));
      bar.appendChild(btn("← Move","Move page left",function(){movePage(i,-1);}));
      bar.appendChild(btn("Move →","Move page right",function(){movePage(i,1);}));
      bar.appendChild(btn("✕ Delete","Delete this page",function(){d.pages.splice(i,1);delete d.sel[pg.id];scheduleSave();renderGrid();},"pg-del"));
      card.appendChild(im);card.appendChild(n);card.appendChild(bar);
      card.addEventListener("dragstart",function(e){e.dataTransfer.setData("text/plain",String(i));try{e.dataTransfer.effectAllowed="move";}catch(err){}card.classList.add("dragging");});
      card.addEventListener("dragend",function(){card.classList.remove("dragging");});
      card.addEventListener("dragover",function(e){e.preventDefault();try{e.dataTransfer.dropEffect="move";}catch(err){}});
      card.addEventListener("drop",function(e){
        e.preventDefault();var from=parseInt(e.dataTransfer.getData("text/plain"),10);
        if(isNaN(from)||from===i)return;
        var it=d.pages.splice(from,1)[0];d.pages.splice(i,0,it);scheduleSave();renderGrid();
      });
      card.addEventListener("keydown",function(e){
        if(e.altKey&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();movePage(i,e.key==="ArrowLeft"?-1:1);}
      });
      box.appendChild(card);
    });
  }
  function movePage(i,dir){
    var j=i+dir;if(j<0||j>=d.pages.length)return;
    var t=d.pages[i];d.pages[i]=d.pages[j];d.pages[j]=t;scheduleSave();renderGrid();
    var cards=stEl("psPages").children;if(cards[j])cards[j].focus();
  }
  d._renderGrid=renderGrid;

  /* ---- adding content ---- */
  function addPdfBytes(bytes,name){
    var sid=d.sources.length;d.sources.push({bytes:bytes,name:name,libDoc:null,jsDoc:null});
    return jsDoc(sid).then(function(doc){
      var chain=Promise.resolve();
      for(var p=0;p<doc.numPages;p++)(function(p){
        chain=chain.then(function(){return doc.getPage(p+1);}).then(function(page){
          var vp=page.getViewport({scale:1});
          d.pages.push({id:d.uid++,kind:"pdf",sid:sid,pageIdx:p,w:vp.width,h:vp.height,rot:0,ann:[],redactions:[],label:name});
        });
      })(p);
      return chain.then(function(){return scanFormFields(sid);});
    });
  }
  function addFiles(files){
    var chain=Promise.resolve(),added=0;
    Array.prototype.forEach.call(files,function(f){
      chain=chain.then(function(){
        if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){
          return f.arrayBuffer().then(function(ab){return addPdfBytes(new Uint8Array(ab),f.name);}).then(function(){added++;});
        }
        if(f.type.indexOf("image/")===0){
          return stLoadImage(f).then(function(im){
            d.pages.push({id:d.uid++,kind:"img",img:im,w:im.width,h:im.height,rot:0,ann:[],redactions:[],label:f.name});added++;
          });
        }
        return null;
      }).catch(function(e){msg("Could not add "+f.name+": "+e.message,false);});
    });
    chain.then(function(){
      scheduleSave();
      if(d.tab==="organize")renderGrid();else if(d.tab==="edit")drawEditor();else drawRedact();
      if(added)msg("Added — "+d.pages.length+" page(s) total.",true);
    });
  }
  var fi=stEl("psFile");
  fi.addEventListener("change",function(){if(fi.files&&fi.files.length)addFiles(fi.files);fi.value="";});
  var stage=stEl("psPages");
  stage.addEventListener("dragover",function(e){e.preventDefault();});
  stage.addEventListener("drop",function(e){e.preventDefault();if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length)addFiles(e.dataTransfer.files);});
  if(typeof window.registerHandoffHandler==="function")window.registerHandoffHandler("pdf-studio",function(f){addFiles([f]);});
  stEl("psBlank").addEventListener("click",function(){
    d.pages.push({id:d.uid++,kind:"blank",w:595,h:842,rot:0,ann:[],redactions:[],label:"Blank (A4)"});scheduleSave();renderGrid();
  });
  stEl("psDemo").addEventListener("click",function(){
    msg("Building a demo PDF with AcroForm fields…",true);
    (async function(){
      var doc=await PDFLib.PDFDocument.create();
      var font=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      var body=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      var form=doc.getForm();
      [["Quarterly Report Q4","Revenue grew 12% quarter on quarter to $4.2M.","Confidential Contact: asha.verma@acme.internal"],["Pipeline Notes","Nightly ETL finished in 41 minutes.","Two sources needed schema drift fixes."],["Sign-Off & Approval","Complete the approval fields below before sharing.","Account Reference: ACCT-9928-SECRET"]].forEach(function(s,idx){
        var pg=doc.addPage([595,842]);
        pg.drawText(s[0],{x:56,y:760,size:22,font:font,color:PDFLib.rgb(0.15,0.1,0.06)});
        pg.drawText(s[1],{x:56,y:716,size:13,font:body,color:PDFLib.rgb(0.3,0.24,0.18)});
        pg.drawText(s[2],{x:56,y:692,size:13,font:body,color:PDFLib.rgb(0.3,0.24,0.18)});
        if(idx===2){
          pg.drawText("Reviewer Name:",{x:56,y:620,size:12,font:font,color:PDFLib.rgb(0.15,0.1,0.06)});
          var tf=form.createTextField("Reviewer_Name");tf.setText("Asha Verma");tf.addToPage(pg,{x:170,y:612,width:240,height:24});
          pg.drawText("Approved for Release:",{x:56,y:578,size:12,font:font,color:PDFLib.rgb(0.15,0.1,0.06)});
          var cb=form.createCheckBox("Approved");cb.check();cb.addToPage(pg,{x:205,y:575,width:18,height:18});
        }
      });
      var bytes=await doc.save();
      await addPdfBytes(bytes,"demo-report.pdf");
      scheduleSave();
      renderGrid();msg("Demo PDF added (3 pages + 2 AcroForm fields) — explore Organize, Edit & Annotate, or Secure Redact.",true);
    })().catch(function(e){msg("Demo failed: "+e.message,false);});
  });
  stEl("psClear").addEventListener("click",function(){d.pages=[];d.sources=[];d.formFields=[];d.sel={};d.editIdx=0;d.redactIdx=0;idbClear();renderFormFields();renderGrid();});
  stEl("psSelectAll").addEventListener("click",function(){d.pages.forEach(function(p){d.sel[p.id]=true;});renderGrid();});
  stEl("psSelectNone").addEventListener("click",function(){d.sel={};renderGrid();});
  var psOzIn=stEl("psOrgZoomIn"),psOzOut=stEl("psOrgZoomOut");
  if(psOzIn)psOzIn.addEventListener("click",function(){d.orgZoom=Math.min(320,(d.orgZoom||172)+34);renderGrid();});
  if(psOzOut)psOzOut.addEventListener("click",function(){d.orgZoom=Math.max(104,(d.orgZoom||172)-34);renderGrid();});

  /* ---- IndexedDB Draft Recovery Check ---- */
  idbGet().then(function(draft){
    if(!draft||!draft.pages||!draft.pages.length||d.pages.length)return;
    var ban=stEl("psDraftBanner"),txt=stEl("psDraftText");
    if(!ban)return;
    var when=draft.savedAt?new Date(draft.savedAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"earlier";
    if(txt)txt.textContent="Saved PDF Studio session found ("+draft.pages.length+" page(s), saved at "+when+").";
    ban.hidden=false;
    stEl("psDraftDiscard").addEventListener("click",function(){idbClear();ban.hidden=true;msg("Saved draft discarded.",true);});
    stEl("psDraftResume").addEventListener("click",function(){
      ban.hidden=true;msg("Restoring saved session…",true);
      d.sources=(draft.sources||[]).map(function(s){return {name:s.name,bytes:new Uint8Array(s.bytes),libDoc:null,jsDoc:null};});
      d.formFields=(draft.formFields||[]).map(function(f){return Object.assign({},f);});
      var chain=Promise.resolve(),restored=[];
      (draft.pages||[]).forEach(function(p){
        chain=chain.then(function(){
          if(p.kind==="img"&&p.imgData){
            return stLoadImage(p.imgData).then(function(im){restored.push(Object.assign({},p,{img:im,redactions:p.redactions||[]}));});
          }
          restored.push(Object.assign({},p,{redactions:p.redactions||[]}));
        });
      });
      chain.then(function(){
        d.pages=restored;d.uid=restored.reduce(function(m,p){return Math.max(m,p.id||0);},0)+1;
        renderFormFields();renderGrid();msg("Restored "+d.pages.length+" page(s) from saved session.",true);
      });
    });
  });

  /* ---- coordinate mapping helpers for pdf.js text blocks ---- */
  function mapPointFromNative(pg,u,v){
    if(pg.rot===90)return [1-v,u];
    if(pg.rot===180)return [1-u,1-v];
    if(pg.rot===270)return [v,1-u];
    return [u,v];
  }
  function getPageTextBlocks(pg){
    if(!pg||pg.kind!=="pdf")return Promise.resolve([]);
    return jsDoc(pg.sid).then(function(doc){return doc.getPage(pg.pageIdx+1);}).then(function(page){
      var vp=page.getViewport({scale:1});
      return page.getTextContent().then(function(tc){
        var out=[];
        (tc.items||[]).forEach(function(it){
          var str=(it.str||"").trim();
          if(!str)return;
          var tr=it.transform; /* [a,b,c,d,e,f] */
          var x=tr[4],yBot=tr[5],h=Math.max(8,Math.hypot(tr[2],tr[3])||Math.abs(tr[0])||12),w=Math.max(6,it.width||str.length*h*0.52);
          var nx1=Math.max(0,Math.min(1,x/vp.width)),nx2=Math.max(0,Math.min(1,(x+w)/vp.width));
          var ny1=Math.max(0,Math.min(1,1-(yBot+h*1.05)/vp.height)),ny2=Math.max(0,Math.min(1,1-(yBot-h*0.2)/vp.height));
          var p1=mapPointFromNative(pg,nx1,ny1),p2=mapPointFromNative(pg,nx2,ny2);
          out.push({str:str,x:Math.min(p1[0],p2[0]),y:Math.min(p1[1],p2[1]),x2:Math.max(p1[0],p2[0]),y2:Math.max(p1[1],p2[1]),fontH:h/vp.height});
        });
        return out;
      });
    }).catch(function(){return [];});
  }
  function sampleBgHex(canvas,box){
    try{
      if(!canvas)return "#ffffff";
      var x=canvas.getContext("2d"),W=canvas.width,H=canvas.height;
      var sx=Math.max(0,Math.min(W-1,Math.round(box.x*W)-3));
      var sy=Math.max(0,Math.min(H-1,Math.round(box.y*H)-3));
      var p=x.getImageData(sx,sy,1,1).data;
      if(p[3]<200)return "#ffffff";
      return "#"+[p[0],p[1],p[2]].map(function(v){return v.toString(16).padStart(2,"0");}).join("");
    }catch(e){return "#ffffff";}
  }

  /* ---- Edit & Annotate Canvas + Zoom ---- */
  var ecv=stEl("psCanvas"),ectx=ecv.getContext("2d"),edStage=stEl("psEdStage");
  function applyPsZoom(){
    var zv=stEl("psZoomVal"),z100=stEl("psZoom100"),zFit=stEl("psZoomFit");
    if(z100)z100.classList.toggle("on",d.zoom===1);
    if(zFit)zFit.classList.toggle("on",d.zoom==="fit");
    if(!edStage)return;
    if(d.zoom==="fit"){
      edStage.classList.remove("st-scroll");ecv.style.width="";ecv.style.height="";
      if(zv)zv.textContent="Fit";
    }else{
      edStage.classList.add("st-scroll");
      ecv.style.width=Math.round(ecv.width*d.zoom)+"px";ecv.style.height=Math.round(ecv.height*d.zoom)+"px";
      if(zv)zv.textContent=Math.round(d.zoom*100)+"%";
    }
  }
  if(stEl("psZoomFit"))stEl("psZoomFit").addEventListener("click",function(){d.zoom="fit";applyPsZoom();});
  if(stEl("psZoom100"))stEl("psZoom100").addEventListener("click",function(){d.zoom=1;applyPsZoom();});
  if(stEl("psZoomIn"))stEl("psZoomIn").addEventListener("click",function(){d.zoom=d.zoom==="fit"?1.25:Math.min(3,Math.round((d.zoom+0.25)*100)/100);applyPsZoom();});
  if(stEl("psZoomOut"))stEl("psZoomOut").addEventListener("click",function(){d.zoom=d.zoom==="fit"?0.75:Math.max(0.35,Math.round((d.zoom-0.25)*100)/100);applyPsZoom();});
  if(stEl("psPrevPage"))stEl("psPrevPage").addEventListener("click",function(){if(d.editIdx>0){d.editIdx--;d.selTextBlock=null;drawEditor();}});
  if(stEl("psNextPage"))stEl("psNextPage").addEventListener("click",function(){if(d.editIdx<d.pages.length-1){d.editIdx++;d.selTextBlock=null;drawEditor();}});

  Array.prototype.forEach.call(document.querySelectorAll("[data-pstool]"),function(b){
    b.addEventListener("click",function(){
      Array.prototype.forEach.call(document.querySelectorAll("[data-pstool]"),function(x){x.classList.remove("on");});
      b.classList.add("on");d.tool=b.getAttribute("data-pstool");
      stEl("psSigPad").hidden=d.tool!=="sign";
      var rb=stEl("psReplaceBar");if(rb)rb.hidden=d.tool!=="replace";
      d.selTextBlock=null;
      if(d.tool==="replace"&&d.pages[d.editIdx]){
        getPageTextBlocks(d.pages[d.editIdx]).then(function(blks){d.textBlocks=blks;drawEditor();});
      }else{
        drawEditor();
      }
    });
  });

  function renderBase(pg,scale){
    var scReq=scale||1.5;
    if(pg.kind==="blank"){
      var c=document.createElement("canvas");c.width=Math.round(pg.w*scReq);c.height=Math.round(pg.h*scReq);
      var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);
      return Promise.resolve(rotateBitmap(c,pg.rot));
    }
    if(pg.kind==="img"){
      var c2=document.createElement("canvas");var s2=scale?Math.min(2,scale*792/Math.max(pg.img.width,pg.img.height)):Math.min(1,900/pg.img.width);
      c2.width=Math.max(1,Math.round(pg.img.width*s2));c2.height=Math.max(1,Math.round(pg.img.height*s2));
      c2.getContext("2d").drawImage(pg.img,0,0,c2.width,c2.height);
      return Promise.resolve(rotateBitmap(c2,pg.rot));
    }
    return jsDoc(pg.sid).then(function(doc){return doc.getPage(pg.pageIdx+1);}).then(function(page){
      var vp=page.getViewport({scale:1});
      var sc=scale?scale:Math.min(2,900/vp.width);
      var vp2=page.getViewport({scale:sc});
      var c3=document.createElement("canvas");c3.width=Math.round(vp2.width);c3.height=Math.round(vp2.height);
      return page.render({canvasContext:c3.getContext("2d"),viewport:vp2}).promise.then(function(){return rotateBitmap(c3,pg.rot);});
    });
  }
  function drawAnn(x,w,h,list){
    list.forEach(function(a){
      var col=a.color||"#26190e";
      x.strokeStyle=col;x.fillStyle=col;x.lineCap="round";x.lineJoin="round";
      x.lineWidth=Math.max(1,(a.w||0.004)*w);
      if(a.type==="highlight"){x.save();x.globalAlpha=0.35;x.fillRect(a.x*w,a.y*h,(a.x2-a.x)*w,(a.y2-a.y)*h);x.restore();}
      else if(a.type==="whiteout"){x.fillStyle="#ffffff";x.fillRect(a.x*w,a.y*h,(a.x2-a.x)*w,(a.y2-a.y)*h);}
      else if(a.type==="replace"){
        var rx=Math.min(a.x,a.x2)*w,ry=Math.min(a.y,a.y2)*h,rw=Math.abs(a.x2-a.x)*w,rh=Math.abs(a.y2-a.y)*h;
        x.fillStyle=a.bgColor||"#ffffff";
        x.fillRect(rx-2,ry-1,rw+4,rh+2);
        x.fillStyle=col;
        var fs=Math.max(10,Math.round((a.size?a.size*h:rh*0.78)));
        x.font="600 "+fs+"px Inter, Arial, sans-serif";x.textBaseline="middle";
        x.fillText(a.text||"",rx+1,ry+rh*0.52);
      }
      else if(a.type==="rect"){x.strokeRect(a.x*w,a.y*h,(a.x2-a.x)*w,(a.y2-a.y)*h);}
      else if(a.type==="ellipse"){x.beginPath();x.ellipse((a.x+a.x2)/2*w,(a.y+a.y2)/2*h,Math.abs(a.x2-a.x)*w/2,Math.abs(a.y2-a.y)*h/2,0,0,7);x.stroke();}
      else if(a.type==="underline"){x.beginPath();x.moveTo(a.x*w,a.y2*h);x.lineTo(a.x2*w,a.y2*h);x.stroke();}
      else if(a.type==="strike"){var my=(a.y+a.y2)/2*h;x.beginPath();x.moveTo(a.x*w,my);x.lineTo(a.x2*w,my);x.stroke();}
      else if(a.type==="line"){x.beginPath();x.moveTo(a.x*w,a.y*h);x.lineTo(a.x2*w,a.y2*h);x.stroke();}
      else if(a.type==="arrow"){
        x.beginPath();x.moveTo(a.x*w,a.y*h);x.lineTo(a.x2*w,a.y2*h);x.stroke();
        var ang=Math.atan2((a.y2-a.y)*h,(a.x2-a.x)*w),hl=Math.max(9,(a.w||0.004)*w*3.4);
        x.beginPath();x.moveTo(a.x2*w,a.y2*h);x.lineTo(a.x2*w-hl*Math.cos(ang-0.42),a.y2*h-hl*Math.sin(ang-0.42));
        x.moveTo(a.x2*w,a.y2*h);x.lineTo(a.x2*w-hl*Math.cos(ang+0.42),a.y2*h-hl*Math.sin(ang+0.42));x.stroke();
      }
      else if(a.type==="draw"){
        x.beginPath();a.pts.forEach(function(p,i){if(i===0)x.moveTo(p[0]*w,p[1]*h);else x.lineTo(p[0]*w,p[1]*h);});x.stroke();
      }
      else if(a.type==="text"){
        x.font=(a.font==="sign"?"italic 700 ":"800 ")+(a.size*h)+"px "+(a.font==="sign"?"Georgia, 'Times New Roman', serif":"Inter, Arial, sans-serif");
        x.textBaseline="top";x.fillText(a.text,a.x*w,a.y*h);
      }
      else if(a.type==="note"){
        var nb=SPB2.annBox(a);
        x.save();x.fillStyle="#ffe58a";x.strokeStyle="#c9a227";x.lineWidth=1.2;
        x.fillRect(nb.x*w,nb.y*h,(nb.x2-nb.x)*w,(nb.y2-nb.y)*h);
        x.strokeRect(nb.x*w,nb.y*h,(nb.x2-nb.x)*w,(nb.y2-nb.y)*h);
        x.fillStyle="#4a3a08";x.font="600 "+Math.max(9,(a.size||0.028)*h*0.72)+"px Inter, Arial, sans-serif";
        x.textBaseline="top";
        var words=String(a.text||"").split(/\s+/),line="",ly=nb.y*h+4,maxW=(nb.x2-nb.x)*w-8;
        words.forEach(function(word){
          var trial=line?line+" "+word:word;
          if(x.measureText(trial).width>maxW&&line){x.fillText(line,nb.x*w+4,ly);ly+=(a.size||0.028)*h*0.85;line=word;}
          else line=trial;
        });
        if(line)x.fillText(line,nb.x*w+4,ly);
        x.restore();
      }
      else if(a.type==="image"&&a.img){
        var iw=a.iw*w,ih=iw*a.img.height/a.img.width;
        x.drawImage(a.img,a.x*w,a.y*h,iw,ih);
      }
    });
  }
  function renderThumbs(){
    var box=stEl("psThumbs");if(!box)return;
    if(box.getAttribute("data-count")===String(d.pages.length)&&box.children.length===d.pages.length){
      Array.prototype.forEach.call(box.children,function(c,i){c.classList.toggle("on",i===d.editIdx);});
      return;
    }
    box.setAttribute("data-count",String(d.pages.length));box.innerHTML="";
    box.style.cssText="display:flex;gap:6px;overflow-x:auto;padding:6px 2px;max-width:100%";
    d.pages.forEach(function(pg,i){
      var b=document.createElement("button");b.type="button";
      b.className="ps-thumb"+(i===d.editIdx?" on":"");
      b.title="Go to page "+(i+1);b.setAttribute("aria-label","Go to page "+(i+1));
      b.style.cssText="flex:0 0 auto;padding:2px;border:2px solid "+(i===d.editIdx?"var(--accent,#f2517c)":"var(--line,#d8cbb2)")+";border-radius:6px;background:#fff;cursor:pointer";
      var im=document.createElement("img");im.alt="Page "+(i+1);im.style.cssText="height:64px;display:block;max-width:90px;object-fit:contain";
      if(pg._thumbUrl)im.src=pg._thumbUrl;
      else thumbFor(pg).then(function(u){if(u){pg._thumbUrl=u;im.src=u;}});
      var cap=document.createElement("span");cap.textContent=String(i+1);cap.style.cssText="display:block;font-size:.72rem;text-align:center";
      b.appendChild(im);b.appendChild(cap);
      b.addEventListener("click",function(){d.editIdx=i;d.selAnn=-1;syncSelBtn();drawEditor();});
      box.appendChild(b);
    });
  }
  function drawEditor(){
    var pg=d.pages[d.editIdx];
    var lbl=stEl("psEdPage");
    if(!pg){
      if(lbl)lbl.textContent="No pages";
      ecv.width=640;ecv.height=420;ectx.fillStyle="#efe6d4";ectx.fillRect(0,0,640,420);
      ectx.fillStyle="#7d6c57";ectx.font="600 18px Inter,sans-serif";ectx.textAlign="center";
      ectx.fillText("Add a PDF or click Try a demo PDF above",320,210);
      return;
    }
    if(lbl)lbl.textContent="Page "+(d.editIdx+1)+" / "+d.pages.length;
    renderBase(pg).then(function(base){
      d.lastBaseCanvas=base;
      ecv.width=base.width;ecv.height=base.height;
      ectx.drawImage(base,0,0);
      var list=(pg.ann||[]).slice();if(d.draft)list.push(d.draft);
      drawAnn(ectx,ecv.width,ecv.height,list);
      /* visual AcroForm overlay: field outlines on the page itself */
      d.formFields.forEach(function(ff,fi){
        if(!ff.rect||pg.kind!=="pdf"||ff.sid!==pg.sid||ff.pageIdx!==pg.pageIdx)return;
        ectx.save();
        ectx.strokeStyle=fi===d.fieldIdx?"#f2517c":"rgba(29,42,107,0.75)";
        ectx.lineWidth=fi===d.fieldIdx?2.5:1.4;ectx.setLineDash(fi===d.fieldIdx?[]:[5,3]);
        ectx.strokeRect(ff.rect.x*ecv.width,ff.rect.y*ecv.height,(ff.rect.x2-ff.rect.x)*ecv.width,(ff.rect.y2-ff.rect.y)*ecv.height);
        ectx.restore();
      });
      /* selected annotation outline + resize handle */
      if(d.selAnn>=0&&pg.ann&&pg.ann[d.selAnn]){
        var sb=SPB2.annBox(pg.ann[d.selAnn]);
        if(sb){
          ectx.save();ectx.strokeStyle="#f2517c";ectx.lineWidth=2;ectx.setLineDash([6,3]);
          ectx.strokeRect(sb.x*ecv.width,sb.y*ecv.height,(sb.x2-sb.x)*ecv.width,(sb.y2-sb.y)*ecv.height);
          ectx.setLineDash([]);ectx.fillStyle="#f2517c";
          ectx.fillRect(sb.x2*ecv.width-6,sb.y2*ecv.height-6,12,12);
          ectx.restore();
        }
      }
      renderThumbs();
      if(d.tool==="replace"&&d.textBlocks&&d.textBlocks.length){
        ectx.save();
        d.textBlocks.forEach(function(b){
          var sel=(d.selTextBlock===b);
          ectx.strokeStyle=sel?"#f2517c":"rgba(79,142,247,0.55)";
          ectx.lineWidth=sel?2.5:1;
          ectx.setLineDash(sel?[]:[4,3]);
          ectx.strokeRect(b.x*ecv.width,b.y*ecv.height,(b.x2-b.x)*ecv.width,(b.y2-b.y)*ecv.height);
        });
        ectx.restore();
      }
      applyPsZoom();
    });
  }
  stEl("psUndoAnn").addEventListener("click",function(){
    var pg=d.pages[d.editIdx];if(!pg)return;var h=histFor(pg);
    if(h.undo.length){h.redo.push(snapAnn(pg));restoreAnn(pg,h.undo.pop());scheduleSave();drawEditor();}
    else msg("Nothing to undo on this page.",false);
  });
  if(stEl("psRedoAnn"))stEl("psRedoAnn").addEventListener("click",function(){
    var pg=d.pages[d.editIdx];if(!pg)return;var h=histFor(pg);
    if(h.redo.length){h.undo.push(snapAnn(pg));restoreAnn(pg,h.redo.pop());scheduleSave();drawEditor();}
    else msg("Nothing to redo on this page.",false);
  });
  function deleteSelectedAnn(){
    var pg=d.pages[d.editIdx];
    if(!pg||d.selAnn<0||!pg.ann[d.selAnn])return;
    pushHist(pg);pg.ann.splice(d.selAnn,1);d.selAnn=-1;syncSelBtn();scheduleSave();drawEditor();
    msg("Mark deleted. Undo brings it back.",true);
  }
  if(stEl("psDeleteSel"))stEl("psDeleteSel").addEventListener("click",deleteSelectedAnn);
  document.addEventListener("keydown",function(e){
    if((e.key==="Delete"||e.key==="Backspace")&&d.tab==="edit"&&d.selAnn>=0){
      var t=e.target,tag=t&&t.tagName;
      if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||(t&&t.isContentEditable))return;
      e.preventDefault();deleteSelectedAnn();
    }
  });
  stEl("psClearAnn").addEventListener("click",function(){var pg=d.pages[d.editIdx];if(pg&&pg.ann.length){pushHist(pg);pg.ann=[];d.selAnn=-1;syncSelBtn();scheduleSave();drawEditor();}});
  function applySelectedTextReplace(){
    var pg=d.pages[d.editIdx];if(!pg||!d.selTextBlock)return;
    var b=d.selTextBlock,txt=(stEl("psReplaceTxt").value||"").trim();
    var useSample=stEl("psReplaceSampleBg")&&stEl("psReplaceSampleBg").checked;
    var bg=useSample?sampleBgHex(d.lastBaseCanvas,b):"#ffffff";
    pushHist(pg);
    pg.ann.push({type:"replace",x:b.x,y:b.y,x2:b.x2,y2:b.y2,text:txt,bgColor:bg,color:stEl("psColor").value,size:b.fontH||((b.y2-b.y)*0.75)});
    d.selTextBlock=null;
    var ap=stEl("psReplaceApply");if(ap)ap.disabled=true;
    scheduleSave();drawEditor();msg("Text replaced cleanly in-place.",true);
  }
  if(stEl("psReplaceApply"))stEl("psReplaceApply").addEventListener("click",applySelectedTextReplace);
  if(stEl("psReplaceTxt"))stEl("psReplaceTxt").addEventListener("keydown",function(e){if(e.key==="Enter"&&d.selTextBlock){e.preventDefault();applySelectedTextReplace();}});

  var stampFi=stEl("psStampFile");
  stampFi.addEventListener("change",function(){
    if(!stampFi.files||!stampFi.files[0])return;
    stLoadImage(stampFi.files[0]).then(function(im){d.stampImg=im;msg("Stamp image loaded — pick Image stamp and click the page.",true);});
    stampFi.value="";
  });
  /* signature pad */
  var sigCv=stEl("psSigCanvas"),sigX=sigCv.getContext("2d"),sigDraw=null;
  sigX.lineWidth=2.4;sigX.lineCap="round";sigX.strokeStyle="#1d2a6b";
  sigCv.addEventListener("pointerdown",function(e){e.preventDefault();var p=stCanvasPos(e,sigCv);sigDraw={x:p.x*sigCv.width,y:p.y*sigCv.height};});
  sigCv.addEventListener("pointermove",function(e){
    if(!sigDraw)return;var p=stCanvasPos(e,sigCv);
    sigX.beginPath();sigX.moveTo(sigDraw.x,sigDraw.y);sigX.lineTo(p.x*sigCv.width,p.y*sigCv.height);sigX.stroke();
    sigDraw={x:p.x*sigCv.width,y:p.y*sigCv.height};
  });
  sigCv.addEventListener("pointerup",function(){sigDraw=null;});
  stEl("psSigClear").addEventListener("click",function(){sigX.clearRect(0,0,sigCv.width,sigCv.height);});
  function refreshSavedSigBtns(){
    var saved=null;
    try{saved=JSON.parse(localStorage.getItem("stackpile_saved_sig_v1")||"null");}catch(e){}
    var ok=SPB2.savedSigValid(saved)&&saved.kind==="drawn";
    if(stEl("psSigSavedUse"))stEl("psSigSavedUse").hidden=!ok;
    if(stEl("psSigSavedForget"))stEl("psSigSavedForget").hidden=!ok;
    return ok?saved:null;
  }
  stEl("psSigUse").addEventListener("click",function(){
    var dataUrl=sigCv.toDataURL("image/png");
    var im=new Image();im.src=dataUrl;
    im.onload=function(){
      d.sigImg=im;d.sigInitials=false;
      var rem=stEl("psSigRemember");
      if(rem&&rem.checked){
        try{localStorage.setItem("stackpile_saved_sig_v1",JSON.stringify({kind:"drawn",dataUrl:dataUrl}));}catch(e){}
        refreshSavedSigBtns();
        msg("Signature captured and remembered on this device - click the page to place it.",true);
      }else msg("Signature captured - click the page to place it.",true);
    };
  });
  if(stEl("psSigSavedUse"))stEl("psSigSavedUse").addEventListener("click",function(){
    var saved=refreshSavedSigBtns();if(!saved)return;
    var im=new Image();im.src=saved.dataUrl;
    im.onload=function(){d.sigImg=im;d.sigInitials=false;msg("Saved signature loaded - click the page to place it.",true);};
  });
  if(stEl("psSigSavedForget"))stEl("psSigSavedForget").addEventListener("click",function(){
    try{localStorage.removeItem("stackpile_saved_sig_v1");}catch(e){}
    refreshSavedSigBtns();msg("Saved signature forgotten on this device.",true);
  });
  if(stEl("psInitials"))stEl("psInitials").addEventListener("click",function(){
    var ini=SPB2.initials(stEl("psText").value||"");
    if(!ini){msg("Type your name in Text / signature name first - initials come from it.",false);return;}
    d.sigInitials=true;msg("Initials "+ini+" ready - click each page corner where they belong.",true);
  });
  refreshSavedSigBtns();
  /* editor pointer */
  ecv.addEventListener("pointerdown",function(e){
    var pg=d.pages[d.editIdx];if(!pg)return;
    e.preventDefault();try{ecv.setPointerCapture(e.pointerId);}catch(err){}
    var p=stCanvasPos(e,ecv),col=stEl("psColor").value;
    if(d.tool==="select"){
      /* form-field outline click jumps to the field */
      for(var fi2=0;fi2<d.formFields.length;fi2++){
        var ff3=d.formFields[fi2];
        if(ff3.rect&&pg.kind==="pdf"&&ff3.sid===pg.sid&&ff3.pageIdx===pg.pageIdx&&p.x>=ff3.rect.x&&p.x<=ff3.rect.x2&&p.y>=ff3.rect.y&&p.y<=ff3.rect.y2){
          gotoField(fi2);return;
        }
      }
      var hitIdx=SPB2.hitAnn(pg.ann||[],p.x,p.y,0.01);
      d.selAnn=hitIdx;syncSelBtn();
      if(hitIdx>=0){
        var hb=SPB2.annBox(pg.ann[hitIdx]);
        var nearHandle=hb&&Math.abs(p.x-hb.x2)<0.025&&Math.abs(p.y-hb.y2)<0.025;
        d.drag={kind:nearHandle?"resize":"move",idx:hitIdx,sx:p.x,sy:p.y,histPushed:false};
      }
      drawEditor();return;
    }
    if(d.tool==="note"){
      pushHist(pg);
      pg.ann.push({type:"note",x:p.x,y:p.y,text:(stEl("psText").value||"Note").trim()||"Note",size:d.fontSz/800,color:col});
      d.selAnn=pg.ann.length-1;syncSelBtn();scheduleSave();drawEditor();return;
    }
    if(d.tool==="replace"){
      /* First check if user clicked a detected PDF text block */
      var hit=null;
      for(var ti=0;ti<d.textBlocks.length;ti++){
        var tb=d.textBlocks[ti];
        if(p.x>=tb.x-0.005&&p.x<=tb.x2+0.005&&p.y>=tb.y-0.005&&p.y<=tb.y2+0.005){hit=tb;break;}
      }
      if(hit){
        d.selTextBlock=hit;
        var rt=stEl("psReplaceTxt");if(rt){rt.value=hit.str;rt.focus();rt.select();}
        var ap=stEl("psReplaceApply");if(ap)ap.disabled=false;
        drawEditor();
        msg("Selected “"+hit.str+"” — type replacement text & press Enter or click Apply.",true);
        return;
      }
      /* Otherwise allow click-and-drag custom replacement box */
      d.drag={kind:"replace",sx:p.x,sy:p.y};
      var useSample=stEl("psReplaceSampleBg")&&stEl("psReplaceSampleBg").checked;
      var bg=useSample?sampleBgHex(d.lastBaseCanvas,{x:p.x,y:p.y}):"#ffffff";
      d.draft={type:"replace",x:p.x,y:p.y,x2:p.x,y2:p.y,text:(stEl("psReplaceTxt").value||"Updated text"),bgColor:bg,color:col};
      return;
    }
    if(d.tool==="text"||d.tool==="sign"||d.tool==="image"){
      if(d.tool==="image"&&!d.stampImg){msg("Choose a stamp image first.",false);return;}
      pushHist(pg);
      if(d.tool==="text"){
        pg.ann.push({type:"text",x:p.x,y:p.y,text:(stEl("psText").value||"Note").trim()||"Note",size:d.fontSz/800,color:col,w:d.lineW/1000});
      }else if(d.tool==="sign"){
        if(d.sigInitials){
          pg.ann.push({type:"text",x:p.x,y:p.y,text:SPB2.initials(stEl("psText").value||"")||"Initials",size:(d.fontSz+4)/800,color:col,font:"sign",w:d.lineW/1000});
        }else if(d.sigImg)pg.ann.push({type:"image",x:p.x,y:p.y,iw:d.stampW/100,ih:(d.stampW/100)*(d.sigImg.height/d.sigImg.width),img:d.sigImg,color:col});
        else pg.ann.push({type:"text",x:p.x,y:p.y,text:(stEl("psText").value||"Signed").trim()||"Signed",size:(d.fontSz+10)/800,color:col,font:"sign",w:d.lineW/1000});
      }else{
        pg.ann.push({type:"image",x:p.x,y:p.y,iw:d.stampW/100,ih:(d.stampW/100)*(d.stampImg.height/d.stampImg.width),img:d.stampImg,color:col});
      }
      d.selAnn=pg.ann.length-1;syncSelBtn();
      scheduleSave();drawEditor();return;
    }
    if(d.tool==="draw"){
      d.drag={kind:"draw"};d.draft={type:"draw",pts:[[p.x,p.y]],color:col,w:d.lineW/1000};return;
    }
    d.drag={kind:"shape",sx:p.x,sy:p.y};
    d.draft={type:d.tool,x:p.x,y:p.y,x2:p.x,y2:p.y,color:col,w:d.lineW/1000};
  });
  ecv.addEventListener("pointermove",function(e){
    if(!d.drag)return;var p=stCanvasPos(e,ecv);
    if(d.drag.kind==="move"||d.drag.kind==="resize"){
      var pg2=d.pages[d.editIdx];if(!pg2||!pg2.ann[d.drag.idx])return;
      if(!d.drag.histPushed){pushHist(pg2);d.drag.histPushed=true;}
      if(d.drag.kind==="move"){SPB2.moveAnn(pg2.ann[d.drag.idx],p.x-d.drag.sx,p.y-d.drag.sy);d.drag.sx=p.x;d.drag.sy=p.y;}
      else SPB2.resizeAnn(pg2.ann[d.drag.idx],p.x,p.y);
      drawEditor();return;
    }
    if(d.drag.kind==="draw")d.draft.pts.push([p.x,p.y]);
    else{d.draft.x2=p.x;d.draft.y2=p.y;}
    drawEditor();
  });
  function edEnd(){
    if(!d.drag)return;var pg=d.pages[d.editIdx];
    if(d.drag.kind==="move"||d.drag.kind==="resize"){
      d.drag=null;if(pg)scheduleSave();drawEditor();return;
    }
    if(pg&&d.draft){
      pushHist(pg);
      if(d.drag.kind==="replace"){
        var x1=Math.min(d.draft.x,d.draft.x2),x2=Math.max(d.draft.x,d.draft.x2),y1=Math.min(d.draft.y,d.draft.y2),y2=Math.max(d.draft.y,d.draft.y2);
        if((x2-x1)>0.008&&(y2-y1)>0.008){
          d.draft.x=x1;d.draft.x2=x2;d.draft.y=y1;d.draft.y2=y2;d.draft.size=(y2-y1)*0.72;
          pg.ann.push(d.draft);scheduleSave();
        }
      }else{
        pg.ann.push(d.draft);scheduleSave();
      }
    }
    d.draft=null;d.drag=null;drawEditor();
  }
  ecv.addEventListener("pointerup",edEnd);
  ecv.addEventListener("pointercancel",edEnd);

  /* ---- Secure Redact Tab ---- */
  var rcv=stEl("psRCanvas"),rctx=rcv.getContext("2d");
  function updateRedactSummary(){
    var sum=stEl("psRedactSummary");if(!sum)return;
    var tot=0,pgs=0;
    d.pages.forEach(function(p){if(p.redactions&&p.redactions.length){tot+=p.redactions.length;pgs++;}});
    sum.textContent=tot+" redaction box(es) across "+pgs+" page(s). Only pages with redactions are rasterized at 2× on export; all other pages remain crisp vector PDFs.";
  }
  function drawRedact(){
    updateRedactSummary();
    var pg=d.pages[d.redactIdx],lbl=stEl("psRPage");
    if(!pg){
      if(lbl)lbl.textContent="No pages";
      rcv.width=640;rcv.height=420;rctx.fillStyle="#efe6d4";rctx.fillRect(0,0,640,420);
      rctx.fillStyle="#7d6c57";rctx.font="600 18px Inter,sans-serif";rctx.textAlign="center";
      rctx.fillText("Add a PDF first to securely redact pages",320,210);
      return;
    }
    if(lbl)lbl.textContent="Page "+(d.redactIdx+1)+" / "+d.pages.length;
    renderBase(pg).then(function(base){
      rcv.width=base.width;rcv.height=base.height;
      rctx.drawImage(base,0,0);
      drawAnn(rctx,rcv.width,rcv.height,pg.ann||[]);
      var list=(pg.redactions||[]).slice();if(d.rDraft)list.push(d.rDraft);
      list.forEach(function(b){
        var rx=Math.min(b.x,b.x2)*rcv.width,ry=Math.min(b.y,b.y2)*rcv.height,rw=Math.abs(b.x2-b.x)*rcv.width,rh=Math.abs(b.y2-b.y)*rcv.height;
        rctx.fillStyle=b.color||"#000000";rctx.fillRect(rx,ry,rw,rh);
        rctx.strokeStyle="#f2517c";rctx.lineWidth=2;rctx.strokeRect(rx,ry,rw,rh);
      });
    });
  }
  if(stEl("psRedactColour"))stEl("psRedactColour").addEventListener("change",function(){
    d.redactColour=SPB2.redactColour(stEl("psRedactColour").value);drawRedact();
  });
  if(stEl("psRPrev"))stEl("psRPrev").addEventListener("click",function(){if(d.redactIdx>0){d.redactIdx--;drawRedact();}});
  if(stEl("psRNext"))stEl("psRNext").addEventListener("click",function(){if(d.redactIdx<d.pages.length-1){d.redactIdx++;drawRedact();}});
  rcv.addEventListener("pointerdown",function(e){
    var pg=d.pages[d.redactIdx];if(!pg)return;
    e.preventDefault();try{rcv.setPointerCapture(e.pointerId);}catch(err){}
    var p=stCanvasPos(e,rcv);
    d.rDrag=true;d.rDraft={x:p.x,y:p.y,x2:p.x,y2:p.y,color:d.redactColour};drawRedact();
  });
  rcv.addEventListener("pointermove",function(e){
    if(!d.rDrag||!d.rDraft)return;
    var p=stCanvasPos(e,rcv);d.rDraft.x2=p.x;d.rDraft.y2=p.y;drawRedact();
  });
  function rEnd(){
    if(!d.rDrag||!d.rDraft)return;
    var pg=d.pages[d.redactIdx];
    if(pg){
      var x1=Math.min(d.rDraft.x,d.rDraft.x2),x2=Math.max(d.rDraft.x,d.rDraft.x2),y1=Math.min(d.rDraft.y,d.rDraft.y2),y2=Math.max(d.rDraft.y,d.rDraft.y2);
      if((x2-x1)>0.006&&(y2-y1)>0.006){
        pg.redactions=pg.redactions||[];pg.redactions.push({x:x1,y:y1,x2:x2,y2:y2,color:d.rDraft.color||d.redactColour});scheduleSave();
      }
    }
    d.rDrag=false;d.rDraft=null;drawRedact();
  }
  rcv.addEventListener("pointerup",rEnd);
  rcv.addEventListener("pointercancel",rEnd);
  if(stEl("psRedactUndo"))stEl("psRedactUndo").addEventListener("click",function(){var pg=d.pages[d.redactIdx];if(pg&&pg.redactions&&pg.redactions.length){pg.redactions.pop();scheduleSave();drawRedact();}});
  if(stEl("psRedactClearPg"))stEl("psRedactClearPg").addEventListener("click",function(){var pg=d.pages[d.redactIdx];if(pg){pg.redactions=[];scheduleSave();drawRedact();}});
  if(stEl("psRedactClearAll"))stEl("psRedactClearAll").addEventListener("click",function(){d.pages.forEach(function(p){p.redactions=[];});scheduleSave();drawRedact();});
  if(stEl("psRedactFind"))stEl("psRedactFind").addEventListener("click",function(){
    var terms=SPB2.parseRedactTerms(stEl("psRedactQuery").value||"");
    if(!terms.length){msg("Enter text to search and redact - several terms can be separated with commas.",false);return;}
    if(!d.pages.length){msg("Add a PDF first.",false);return;}
    msg("Searching all pages for "+terms.length+" term(s)…",true);
    var perTerm={};terms.forEach(function(t){perTerm[t]=0;});
    Promise.all(d.pages.map(function(pg){
      return getPageTextBlocks(pg).then(function(blks){
        var hits=0;
        blks.forEach(function(b){
          var matched=SPB2.termHits(b.str,terms);
          if(matched.length){
            pg.redactions=pg.redactions||[];
            pg.redactions.push({x:b.x,y:b.y,x2:b.x2,y2:b.y2,color:d.redactColour});
            matched.forEach(function(t){perTerm[t]++;});
            hits++;
          }
        });
        return hits;
      });
    })).then(function(counts){
      var tot=counts.reduce(function(a,b){return a+b;},0);
      var firstHit=counts.findIndex(function(c){return c>0;});
      if(firstHit>=0)d.redactIdx=firstHit;
      scheduleSave();drawRedact();
      var detail=terms.map(function(t){return "“"+t+"”: "+perTerm[t];}).join(", ");
      msg(tot?"Marked "+tot+" match(es) ("+detail+"). Click Export Securely Redacted PDF to burn them permanently.":"No matches in the PDF text layer ("+detail+"). Scanned pages have no text layer - draw boxes by hand there.",tot>0);
    });
  });

  /* ---- export ---- */
  function hexRgb(hex){
    var m=/^#?([0-9a-f]{6})$/i.exec(hex||"");
    if(!m)return PDFLib.rgb(0.15,0.1,0.06);
    var n=parseInt(m[1],16);
    return PDFLib.rgb(((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255);
  }
  function toNative(pg,a){
    function pt(u,v){
      if(pg.rot===90)return [v,1-u];
      if(pg.rot===180)return [1-u,1-v];
      if(pg.rot===270)return [1-v,u];
      return [u,v];
    }
    var b=Object.assign({},a);
    if(a.pts)b.pts=a.pts.map(function(p){return pt(p[0],p[1]);});
    if(a.x!==undefined){
      var p1=pt(a.x,a.y),p2=pt(a.x2!==undefined?a.x2:a.x,a.y2!==undefined?a.y2:a.y);
      b.x=Math.min(p1[0],p2[0]);b.y=Math.min(p1[1],p2[1]);
      b.x2=Math.max(p1[0],p2[0]);b.y2=Math.max(p1[1],p2[1]);
      if(a.type==="text"||a.type==="image"||a.type==="note"){var pp=pt(a.x,a.y);b.x=pp[0];b.y=pp[1];b.x2=b.x;b.y2=b.y;}
    }
    return b;
  }
  async function drawAnnPdf(out,page,pg,fonts){
    var W=page.getWidth(),H=page.getHeight();
    for(var i=0;i<(pg.ann||[]).length;i++){
      var a=toNative(pg,pg.ann[i]);
      var col=hexRgb(a.color),lw=Math.max(0.6,(a.w||0.004)*W);
      function Y(v){return H-v*H;}
      if(a.type==="highlight")page.drawRectangle({x:a.x*W,y:Y(a.y2),width:(a.x2-a.x)*W,height:(a.y2-a.y)*H,color:col,opacity:0.35});
      else if(a.type==="whiteout")page.drawRectangle({x:a.x*W,y:Y(a.y2),width:(a.x2-a.x)*W,height:(a.y2-a.y)*H,color:PDFLib.rgb(1,1,1),opacity:1});
      else if(a.type==="replace"){
        var rw=(a.x2-a.x)*W,rh=(a.y2-a.y)*H;
        page.drawRectangle({x:a.x*W-1,y:Y(a.y2)-1,width:rw+2,height:rh+2,color:hexRgb(a.bgColor||"#ffffff"),opacity:1});
        var safeRep=typeof pdfSafeText==="function"?pdfSafeText(a.text||""):String(a.text||"");
        var fs=Math.max(7,a.size?a.size*H:rh*0.76);
        page.drawText(safeRep,{x:a.x*W,y:Y(a.y2)+(rh-fs)*0.35,size:fs,font:fonts.reg,color:col});
      }
      else if(a.type==="rect")page.drawRectangle({x:a.x*W,y:Y(a.y2),width:(a.x2-a.x)*W,height:(a.y2-a.y)*H,borderColor:col,borderWidth:lw});
      else if(a.type==="ellipse")page.drawEllipse({x:(a.x+a.x2)/2*W,y:Y((a.y+a.y2)/2),xScale:Math.abs(a.x2-a.x)*W/2,yScale:Math.abs(a.y2-a.y)*H/2,borderColor:col,borderWidth:lw});
      else if(a.type==="underline")page.drawLine({start:{x:a.x*W,y:Y(a.y2)},end:{x:a.x2*W,y:Y(a.y2)},thickness:lw,color:col});
      else if(a.type==="strike")page.drawLine({start:{x:a.x*W,y:Y((a.y+a.y2)/2)},end:{x:a.x2*W,y:Y((a.y+a.y2)/2)},thickness:lw,color:col});
      else if(a.type==="line")page.drawLine({start:{x:a.x*W,y:Y(a.y)},end:{x:a.x2*W,y:Y(a.y2)},thickness:lw,color:col});
      else if(a.type==="arrow"){
        page.drawLine({start:{x:a.x*W,y:Y(a.y)},end:{x:a.x2*W,y:Y(a.y2)},thickness:lw,color:col});
        var ang=Math.atan2(-(a.y2-a.y)*H,(a.x2-a.x)*W),hl=Math.max(8,lw*3.4);
        var ex=a.x2*W,ey=Y(a.y2);
        page.drawLine({start:{x:ex,y:ey},end:{x:ex-hl*Math.cos(ang-0.42),y:ey+hl*Math.sin(ang-0.42)},thickness:lw,color:col});
        page.drawLine({start:{x:ex,y:ey},end:{x:ex-hl*Math.cos(ang+0.42),y:ey+hl*Math.sin(ang+0.42)},thickness:lw,color:col});
      }
      else if(a.type==="draw"){
        for(var j=1;j<a.pts.length;j++)page.drawLine({start:{x:a.pts[j-1][0]*W,y:Y(a.pts[j-1][1])},end:{x:a.pts[j][0]*W,y:Y(a.pts[j][1])},thickness:lw,color:col});
      }
      else if(a.type==="text"){
        var f=a.font==="sign"?fonts.sign:fonts.bold;
        var safeAnnTxt=typeof pdfSafeText==="function"?pdfSafeText(a.text):String(a.text||"");
        page.drawText(safeAnnTxt,{x:a.x*W,y:Y(a.y)-a.size*H*0.8,size:a.size*H,font:f,color:col});
      }
      else if(a.type==="note"){
        var nb2=SPB2.annBox(a);
        page.drawRectangle({x:a.x*W,y:Y(nb2.y2),width:(nb2.x2-nb2.x)*W,height:(nb2.y2-nb2.y)*H,color:PDFLib.rgb(1,0.9,0.54),borderColor:PDFLib.rgb(0.79,0.64,0.15),borderWidth:0.8});
        var safeNote=typeof pdfSafeText==="function"?pdfSafeText(a.text||""):String(a.text||"");
        var nfs=Math.max(7,(a.size||0.028)*H*0.72);
        var nwords=safeNote.split(/\s+/),nline="",nly=Y(a.y)-nfs-3,nmax=(nb2.x2-nb2.x)*W-8;
        nwords.forEach(function(word){
          var trial=nline?nline+" "+word:word;
          if(fonts.reg.widthOfTextAtSize(trial,nfs)>nmax&&nline){
            page.drawText(nline,{x:a.x*W+4,y:nly,size:nfs,font:fonts.reg,color:PDFLib.rgb(0.29,0.23,0.03)});
            nly-=nfs*1.18;nline=word;
          }else nline=trial;
        });
        if(nline)page.drawText(nline,{x:a.x*W+4,y:nly,size:nfs,font:fonts.reg,color:PDFLib.rgb(0.29,0.23,0.03)});
      }
      else if(a.type==="image"&&a.img){
        var iw2=a.iw*W,ih2=iw2*a.img.height/a.img.width;
        var cnv=document.createElement("canvas");cnv.width=a.img.width;cnv.height=a.img.height;
        cnv.getContext("2d").drawImage(a.img,0,0);
        var png=await out.embedPng(cnv.toDataURL("image/png"));
        page.drawImage(png,{x:a.x*W,y:Y(a.y)-ih2,width:iw2,height:ih2});
      }
    }
  }
  async function getPreparedSourceDoc(sid){
    var dirtyFields=d.formFields.filter(function(f){return f.sid===sid&&f.dirty;});
    var flattenWanted=!stEl("psFlattenForm")||stEl("psFlattenForm").checked;
    var hasFields=d.formFields.some(function(f){return f.sid===sid;});
    if(!dirtyFields.length&&!(flattenWanted&&hasFields))return libDoc(sid);
    var fresh=(typeof loadPdfDocSafe==="function")?await loadPdfDocSafe(d.sources[sid].bytes.slice(0)):await PDFLib.PDFDocument.load(d.sources[sid].bytes.slice(0),{ignoreEncryption:true});
    try{
      var form=fresh.getForm();
      dirtyFields.forEach(function(ff){
        try{
          if(ff.kind==="check"){var cb=form.getCheckBox(ff.name);if(ff.value)cb.check();else cb.uncheck();}
          else if(ff.kind==="dropdown"){
            var dd=null;
            try{dd=form.getDropdown(ff.name);}catch(e3){}
            if(!dd){try{dd=form.getOptionList(ff.name);}catch(e4){}}
            if(!dd){try{dd=form.getRadioGroup(ff.name);}catch(e5){}}
            if(dd&&ff.value)dd.select(ff.value);
          }
          else{var tf=form.getTextField(ff.name);tf.setText(String(ff.value||""));}
        }catch(e){}
      });
      try{form.updateFieldAppearances();}catch(e){}
      if(flattenWanted){try{form.flatten();}catch(e){}}
    }catch(e){}
    return fresh;
  }
  async function buildPdf(pages,withWm){
    var out=await PDFLib.PDFDocument.create();
    var fonts={reg:await out.embedFont(PDFLib.StandardFonts.Helvetica),bold:await out.embedFont(PDFLib.StandardFonts.HelveticaBold),sign:await out.embedFont(PDFLib.StandardFonts.TimesRomanItalic)};
    var preparedSrc={};
    var rasterCount=0;
    for(var i=0;i<pages.length;i++){
      var pg=pages[i],page;
      var hasRedacts=pg.redactions&&pg.redactions.length>0;
      if(hasRedacts){
        /* Selective per-page 2x rasterization: burns redaction boxes permanently into pixels! */
        rasterCount++;
        var base2x=await renderBase(pg,2.0);
        var rx=base2x.getContext("2d");
        drawAnn(rx,base2x.width,base2x.height,pg.ann||[]);
        pg.redactions.forEach(function(b){
          rx.fillStyle=b.color||"#000000";
          rx.fillRect(Math.min(b.x,b.x2)*base2x.width,Math.min(b.y,b.y2)*base2x.height,Math.abs(b.x2-b.x)*base2x.width,Math.abs(b.y2-b.y)*base2x.height);
        });
        var dispW=(pg.rot===90||pg.rot===270)?pg.h:pg.w;
        var dispH=(pg.rot===90||pg.rot===270)?pg.w:pg.h;
        var pngEmb=await out.embedPng(base2x.toDataURL("image/png"));
        page=out.addPage([dispW,dispH]);
        page.drawImage(pngEmb,{x:0,y:0,width:dispW,height:dispH});
      }else if(pg.kind==="pdf"){
        if(!preparedSrc[pg.sid])preparedSrc[pg.sid]=await getPreparedSourceDoc(pg.sid);
        var copied=await out.copyPages(preparedSrc[pg.sid],[pg.pageIdx]);
        page=copied[0];out.addPage(page);
        if(pg.rot){var cur=page.getRotation().angle;page.setRotation(PDFLib.degrees((cur+pg.rot)%360));}
        await drawAnnPdf(out,page,pg,fonts);
      }else if(pg.kind==="img"){
        var sc=Math.min(1,792/Math.max(pg.img.width,pg.img.height));
        var pw=pg.img.width*sc*0.5,ph=pg.img.height*sc*0.5;
        var cnv2=document.createElement("canvas");
        var isc=Math.min(1,1600/Math.max(pg.img.width,pg.img.height));
        cnv2.width=Math.round(pg.img.width*isc);cnv2.height=Math.round(pg.img.height*isc);
        cnv2.getContext("2d").drawImage(pg.img,0,0,cnv2.width,cnv2.height);
        var emb=await out.embedPng(cnv2.toDataURL("image/png"));
        page=out.addPage([pw,ph]);
        page.drawImage(emb,{x:0,y:0,width:pw,height:ph});
        if(pg.rot)page.setRotation(PDFLib.degrees(pg.rot));
        await drawAnnPdf(out,page,pg,fonts);
      }else{
        page=out.addPage([pg.w,pg.h]);
        if(pg.rot)page.setRotation(PDFLib.degrees(pg.rot));
        await drawAnnPdf(out,page,pg,fonts);
      }
      if(withWm){
        var wm=(stEl("psWmText").value||"").trim();
        if(wm){
          var safeWm=typeof pdfSafeText==="function"?pdfSafeText(wm):wm;
          var f2=fonts.bold,W2=page.getWidth(),H2=page.getHeight();
          var tw=f2.widthOfTextAtSize(safeWm,d.wmSize);
          page.drawText(safeWm,{x:W2/2-tw/2,y:H2/2-d.wmSize/2,size:d.wmSize,font:f2,color:hexRgb(stEl("psWmColor").value),opacity:d.wmOp/100,rotate:PDFLib.degrees(d.wmAngle)});
        }
      }
    }
    var outBytes=await out.save();
    var verified=typeof verifyPdfBytes==="function"?await verifyPdfBytes(outBytes):outBytes;
    return {bytes:verified,rasterCount:rasterCount};
  }
  function doDownload(fileName){
    if(!d.pages.length){msg("Add at least one page first.",false);return;}
    msg("Building & verifying your PDF…",true);
    buildPdf(d.pages,true).then(function(res){
      /* The button says Download, so it downloads — no second staged link. */
      var blob=new Blob([res.bytes],{type:"application/pdf"});
      var url=URL.createObjectURL(blob);
      var a=document.createElement("a");a.href=url;a.download=fileName||"finished.pdf";
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(function(){URL.revokeObjectURL(url);},4000);
      var note=d.pages.length+" page(s) · "+stFmtBytes(res.bytes.length)+(res.rasterCount?" · "+res.rasterCount+" page(s) securely rasterized at 2×, "+(d.pages.length-res.rasterCount)+" kept vector":" · crisp vector PDF");
      var info=stEl("psDlInfo");if(info)info.textContent=note;
      msg("Downloaded "+(fileName||"finished.pdf")+" — "+note+". Check your downloads folder.",true);
    }).catch(function(e){msg("Export failed: "+e.message,false);});
  }
  stEl("psDownload").addEventListener("click",function(){doDownload("finished.pdf");});
  if(stEl("psRedactExport"))stEl("psRedactExport").addEventListener("click",function(){doDownload("redacted.pdf");});
  stEl("psExtract").addEventListener("click",function(){
    var sel=d.pages.filter(function(p){return d.sel[p.id];});
    if(!sel.length){msg("Tick at least one page to extract.",false);return;}
    msg("Extracting "+sel.length+" page(s)…",true);
    buildPdf(sel,false).then(function(res){
      dlBlob(new Blob([res.bytes],{type:"application/pdf"}),"extracted-pages.pdf");
      msg("Extracted "+sel.length+" page(s) into extracted-pages.pdf.",true);
    }).catch(function(e){msg("Extract failed: "+e.message,false);});
  });
  renderGrid();
}
/* ================= CSV STUDIO (workbench data layer) ================= */
var CSV_GRID_CAP=2000;
function csvStudioData(){return WIDGET.data.csv||null;}
function csvStudioSetData(rows,note){
  var d=csvStudioData();if(!d)return;
  d.rows=rows;d.view=rows;d.undoStack=[];
  csvRenderWorkbench(note||"");
}
function csvIsNum(v){return v!==""&&v!==null&&!isNaN(parseFloat(v))&&isFinite(v);}
function csvColProfile(rows,c){
  var vals=[],empty=0,nums=[],distinct={};
  for(var r=1;r<rows.length;r++){
    var v=(rows[r][c]===undefined?"":String(rows[r][c])).trim();
    if(!v){empty++;continue;}
    vals.push(v);distinct[v]=1;
    if(csvIsNum(v))nums.push(parseFloat(v));
  }
  var type=!vals.length?"empty":(nums.length===vals.length?"number":(nums.length/vals.length>0.7?"mixed (mostly number)":"text"));
  var p={type:type,count:vals.length,empty:empty,distinct:Object.keys(distinct).length};
  if(nums.length>=2){
    var s=nums.slice().sort(function(a,b){return a-b;});
    p.min=s[0];p.max=s[s.length-1];
    p.mean=nums.reduce(function(a,b){return a+b;},0)/nums.length;
    p.median=s[Math.floor(s.length/2)];
    var q1=s[Math.floor(s.length*0.25)],q3=s[Math.floor(s.length*0.75)],iqr=q3-q1;
    p.outliers=nums.filter(function(n){return n<q1-1.5*iqr||n>q3+1.5*iqr;}).length;
    p.bins=[];var bw=(p.max-p.min)/10||1;
    for(var b=0;b<10;b++)p.bins.push(0);
    nums.forEach(function(n){var bi=Math.min(9,Math.floor((n-p.min)/bw));p.bins[bi]++;});
  }else{
    var freq={};vals.forEach(function(v){freq[v]=(freq[v]||0)+1;});
    p.top=Object.keys(freq).sort(function(a,b){return freq[b]-freq[a];}).slice(0,5).map(function(k){return [k,freq[k]];});
  }
  return p;
}
function csvRenderWorkbench(note){
  var d=csvStudioData();if(!d)return;
  var rows=d.view,head=rows[0]||[];
  /* column selects */
  ["csvFCol","csvCCol","csvChartX","csvChartY"].forEach(function(id){
    var sel=stEl(id);if(!sel)return;var cur=sel.value;
    sel.innerHTML=head.map(function(h,i){return '<option value="'+i+'">'+esc(h||("col "+(i+1)))+"</option>";}).join("");
    if(cur!==""&&parseInt(cur,10)<head.length)sel.value=cur;
  });
  var info=stEl("csvInfo");
  if(info)info.textContent=(d.rows.length-1)+" row(s) × "+head.length+" column(s)"+(d.view!==d.rows?" · filter active: "+(d.view.length-1)+" row(s) shown":"")+(note?" · "+note:"");
  /* grid: header strip (sort) + editable rows, capped */
  var grid=stEl("csvGrid");if(!grid)return;
  var w=Math.max.apply(null,rows.map(function(r){return r.length;}).concat([1]));
  var capped=rows.length-1>CSV_GRID_CAP;
  var html="<tr>"+head.map(function(h,i){return '<th style="text-align:left;padding:6px 9px;font-size:.8rem;cursor:pointer;white-space:nowrap" data-sorth="'+i+'" title="Sort by this column">'+esc(h||("col "+(i+1)))+" ⇅</th>";}).join("")+"</tr>";
  var lim=Math.min(rows.length,CSV_GRID_CAP+1);
  for(var r=0;r<lim;r++){
    html+="<tr>";
    for(var c=0;c<w;c++)html+='<td><input type="text" data-cr="'+r+'" data-cc="'+c+'" value="'+esc(rows[r][c]!==undefined?rows[r][c]:"").replace(/"/g,"&quot;")+'"'+(capped&&r>0?"":"")+'></td>';
    html+="</tr>";
  }
  grid.innerHTML=html;
  Array.prototype.forEach.call(grid.querySelectorAll("[data-sorth]"),function(th){
    th.addEventListener("click",function(){
      var c=parseInt(th.getAttribute("data-sorth"),10);
      var same=d.sortCol===c;
      d.sortDir=same&&d.sortDir==="asc"?"desc":"asc";
      d.sortCol=c;
      csvSortBy(c,d.sortDir);
    });
  });
  Array.prototype.forEach.call(grid.querySelectorAll("input[data-cr]"),function(inp){
    inp.addEventListener("change",function(){
      var r=parseInt(inp.getAttribute("data-cr"),10),c=parseInt(inp.getAttribute("data-cc"),10);
      if(d.view[r])d.view[r][c]=inp.value;
      if(r===0)csvRenderWorkbench("header edited");
    });
  });
  if(capped){
    var inf2=stEl("csvInfo");
    if(inf2)inf2.textContent+=" · grid preview shows the first "+CSV_GRID_CAP+" rows — profile, clean, chart and export still use all "+(rows.length-1)+" rows";
  }
  csvRenderProfile();
}
function csvRenderProfile(){
  var d=csvStudioData();if(!d)return;
  var box=stEl("csvProfile");if(!box)return;
  var rows=d.view,head=rows[0]||[];
  if(rows.length<2){box.innerHTML='<p class="st-note" style="padding:10px">No data rows to profile yet.</p>';return;}
  var html='<table><tr><th>Column</th><th>Type</th><th>Values</th><th>Empty</th><th>Distinct</th><th>Stats / top values</th></tr>';
  head.forEach(function(h,c){
    var p=csvColProfile(rows,c),stats="";
    if(p.bins){
      var mx=Math.max.apply(null,p.bins);
      stats="min "+(+p.min.toFixed(4))+" · max "+(+p.max.toFixed(4))+" · mean "+(+p.mean.toFixed(4))+" · median "+(+p.median.toFixed(4))+(p.outliers?" · <b>"+p.outliers+" outlier(s)</b>":" · no outliers")
        +'<span class="st-dist">'+p.bins.map(function(b){return '<i style="height:'+Math.max(8,b/mx*100)+'%"></i>';}).join("")+"</span>";
    }else if(p.top){
      stats=p.top.map(function(t){return esc(t[0])+" ×"+t[1];}).join(" · ");
    }
    html+="<tr><td><b>"+esc(h)+"</b></td><td>"+p.type+"</td><td>"+p.count+"</td><td>"+p.empty+"</td><td>"+p.distinct+"</td><td>"+stats+"</td></tr>";
  });
  box.innerHTML=html+"</table>";
}
function csvSortBy(c,dir){
  var d=csvStudioData();if(!d)return;
  var head=d.view[0],body=d.view.slice(1);
  body.sort(function(a,b){
    var x=(a[c]||"").trim(),y=(b[c]||"").trim();
    if(csvIsNum(x)&&csvIsNum(y))return dir==="asc"?parseFloat(x)-parseFloat(y):parseFloat(y)-parseFloat(x);
    return dir==="asc"?x.localeCompare(y):y.localeCompare(x);
  });
  d.view=[head].concat(body);
  if(d.view===d.rows)d.rows=d.view;
  csvRenderWorkbench("sorted by "+(head[c]||"column "+(c+1))+" ("+dir+")");
}
function csvPushUndo(){
  var d=csvStudioData();if(!d)return;
  try{var s=JSON.stringify(d.rows);if(s.length<3000000){d.undoStack.push(s);if(d.undoStack.length>20)d.undoStack.shift();}}catch(e){}
}
function csvSerialize(rows){
  return rows.map(function(r){return r.map(function(v){return csvCellEsc(String(v===undefined?"":v));}).join(",");}).join("\n");
}
function csvDrawChart(){
  var d=csvStudioData();if(!d)return;
  var box=stEl("csvChart");if(!box)return;
  var type=stEl("csvChartType").value,xi=parseInt(stEl("csvChartX").value,10)||0,yi=parseInt(stEl("csvChartY").value,10)||0;
  var rows=d.view,head=rows[0],body=rows.slice(1);
  var W=720,H=360,PL=56,PB=34,PT=16,PR=14,iw=W-PL-PR,ih=H-PT-PB;
  var svg=['<svg viewBox="0 0 '+W+" "+H+'" role="img" aria-label="CSV chart">'];
  svg.push('<line x1="'+PL+'" y1="'+(PT+ih)+'" x2="'+(PL+iw)+'" y2="'+(PT+ih)+'" stroke="var(--ink-2)" stroke-width="1"/>');
  svg.push('<line x1="'+PL+'" y1="'+PT+'" x2="'+PL+'" y2="'+(PT+ih)+'" stroke="var(--ink-2)" stroke-width="1"/>');
  var COLS=["#f2517c","#4f8ef7","#3ecf6f","#fb8b24","#0e7a5f","#ffcf4d","#7d6c57","#a78bfa"];
  function escT(s){return esc(String(s));}
  if(type==="histogram"){
    var nums=body.map(function(r){return parseFloat(r[xi]);}).filter(function(n){return isFinite(n);});
    if(nums.length<2){box.hidden=false;box.innerHTML='<p class="st-note">Histogram needs at least two numbers in the X column.</p>';return;}
    var mn=Math.min.apply(null,nums),mx=Math.max.apply(null,nums),bw=(mx-mn)/12||1,bins=new Array(12).fill(0);
    nums.forEach(function(n){bins[Math.min(11,Math.floor((n-mn)/bw))]++;});
    var bm=Math.max.apply(null,bins);
    bins.forEach(function(b,i){
      var bh=b/bm*ih,bwid=iw/12;
      svg.push('<rect x="'+(PL+i*bwid+2)+'" y="'+(PT+ih-bh)+'" width="'+(bwid-4)+'" height="'+bh+'" fill="'+COLS[1]+'" rx="3"><title>'+(mn+i*bw).toFixed(2)+"–"+(mn+(i+1)*bw).toFixed(2)+": "+b+"</title></rect>");
    });
    svg.push('<text x="'+(PL+iw/2)+'" y="'+(H-6)+'" text-anchor="middle" font-size="12" fill="var(--ink-2)">'+escT(head[xi])+" (12 bins, "+nums.length+" values)</text>");
  }else if(type==="scatter"){
    var pts=body.map(function(r){return [parseFloat(r[xi]),parseFloat(r[yi])];}).filter(function(p){return isFinite(p[0])&&isFinite(p[1]);});
    if(!pts.length){box.hidden=false;box.innerHTML='<p class="st-note">Scatter needs numbers in both the X and Y columns.</p>';return;}
    var xs=pts.map(function(p){return p[0];}),ys=pts.map(function(p){return p[1];});
    var x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs),y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys);
    pts.slice(0,800).forEach(function(p){
      var cx=PL+(p[0]-x0)/((x1-x0)||1)*iw,cy=PT+ih-(p[1]-y0)/((y1-y0)||1)*ih;
      svg.push('<circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="3.4" fill="'+COLS[0]+'" opacity="0.75"><title>'+p[0]+", "+p[1]+"</title></circle>");
    });
    svg.push('<text x="'+(PL+iw/2)+'" y="'+(H-6)+'" text-anchor="middle" font-size="12" fill="var(--ink-2)">'+escT(head[xi])+" → x, "+escT(head[yi])+" → y ("+pts.length+" points)</text>");
  }else if(type==="pie"){
    var freq=Object.create(null);body.forEach(function(r){var k=(r[xi]||"(empty)").trim()||"(empty)";freq[k]=(freq[k]||0)+1;});
    var keys=Object.keys(freq).sort(function(a,b){return freq[b]-freq[a];}).slice(0,8);
    var tot=keys.reduce(function(a,k){return a+freq[k];},0),cx=W/2,cy=H/2-8,R=Math.min(W,H)/2-46,ang=-Math.PI/2;
    keys.forEach(function(k,i){
      var frac=freq[k]/tot,a2=ang+frac*Math.PI*2;
      var x1=cx+R*Math.cos(ang),y1=cy+R*Math.sin(ang),x2=cx+R*Math.cos(a2),y2=cy+R*Math.sin(a2);
      var large=frac>0.5?1:0;
      svg.push('<path d="M'+cx+" "+cy+" L"+x1.toFixed(1)+" "+y1.toFixed(1)+" A"+R+" "+R+" 0 "+large+" 1 "+x2.toFixed(1)+" "+y2.toFixed(1)+' Z" fill="'+COLS[i%COLS.length]+'"><title>'+escT(k)+": "+freq[k]+" ("+Math.round(frac*100)+"%)</title></path>");
      var mid=(ang+a2)/2,lx=cx+(R+24)*Math.cos(mid),ly=cy+(R+24)*Math.sin(mid);
      svg.push('<text x="'+lx+'" y="'+ly+'" text-anchor="middle" font-size="12" fill="var(--ink)">'+escT(k)+" "+Math.round(frac*100)+"%</text>");
      ang=a2;
    });
    svg.push('<text x="'+cx+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" fill="var(--ink-2)">Share of '+escT(head[xi])+"</text>");
  }else{
    /* bar / line: numeric Y per X row (bar aggregates by X category) */
    var data;
    if(type==="bar"){
      var agg={};body.forEach(function(r){var k=(r[xi]||"").trim()||"(empty)";var v=parseFloat(r[yi]);agg[k]=(agg[k]||0)+(isFinite(v)?v:1);});
      data=Object.keys(agg).slice(0,24).map(function(k){return [k,agg[k]];});
    }else{
      data=body.map(function(r){return [(r[xi]||"").trim(),parseFloat(r[yi])];}).filter(function(p){return isFinite(p[1]);}).slice(0,200);
    }
    if(!data.length){box.hidden=false;box.innerHTML='<p class="st-note">No numeric Y values to chart — pick a numeric column for Y.</p>';return;}
    var mx2=Math.max.apply(null,data.map(function(p){return p[1];})),mn2=Math.min(0,Math.min.apply(null,data.map(function(p){return p[1];})));
    function Y(v){return PT+ih-(v-mn2)/((mx2-mn2)||1)*ih;}
    if(type==="bar"){
      var bw2=iw/data.length;
      data.forEach(function(p,i){
        svg.push('<rect x="'+(PL+i*bw2+2)+'" y="'+Y(p[1])+'" width="'+(bw2-4)+'" height="'+(PT+ih-Y(p[1]))+'" fill="'+COLS[i%COLS.length]+'" rx="3"><title>'+escT(p[0])+": "+p[1]+"</title></rect>");
        if(data.length<=14)svg.push('<text x="'+(PL+i*bw2+bw2/2)+'" y="'+(PT+ih+16)+'" text-anchor="middle" font-size="11" fill="var(--ink-2)">'+escT(String(p[0]).slice(0,10))+"</text>");
      });
    }else{
      var path=data.map(function(p,i){return (i===0?"M":"L")+(PL+i/(Math.max(1,data.length-1))*iw).toFixed(1)+" "+Y(p[1]).toFixed(1);}).join(" ");
      svg.push('<path d="'+path+'" fill="none" stroke="'+COLS[0]+'" stroke-width="2.4"/>');
      data.forEach(function(p,i){svg.push('<circle cx="'+(PL+i/(Math.max(1,data.length-1))*iw).toFixed(1)+'" cy="'+Y(p[1]).toFixed(1)+'" r="3" fill="'+COLS[0]+'"><title>'+escT(p[0])+": "+p[1]+"</title></circle>");});
    }
    svg.push('<text x="'+(PL+iw/2)+'" y="'+(H-6)+'" text-anchor="middle" font-size="12" fill="var(--ink-2)">'+escT(head[xi])+" vs "+escT(head[yi])+"</text>");
  }
  svg.push("</svg>");
  box.hidden=false;box.innerHTML=svg.join("");
}
function initCsvStudio(){
  var d={rows:[],view:[],undoStack:[],sortCol:-1,sortDir:"asc"};
  WIDGET.data.csv=d;
  initCsvEd();
  function cMsg(t,ok){stMsg("csvMsg",t,ok);}
  var add=$("csvAddCol");
  if(add)add.addEventListener("click",function(){
    csvPushUndo();
    d.rows.forEach(function(r,i){r.push(i===0?"col"+(r.length+1):"");});
    csvRenderWorkbench("column added");
  });
  var pasteTog=stEl("csvPasteToggle"),pasteWrap=stEl("csvPasteWrap"),pasteBox=stEl("csvPasteBox");
  if(pasteTog&&pasteWrap)pasteTog.addEventListener("click",function(){pasteWrap.hidden=!pasteWrap.hidden;if(!pasteWrap.hidden&&pasteBox)pasteBox.focus();});
  if(stEl("csvPasteClose")&&pasteWrap)stEl("csvPasteClose").addEventListener("click",function(){pasteWrap.hidden=true;});
  if(stEl("csvPasteLoad")&&pasteBox)stEl("csvPasteLoad").addEventListener("click",function(){
    var rows=parseCsvText(pasteBox.value);
    if(!rows.length){cMsg("Paste valid CSV rows first (first row = header).",false);return;}
    csvStudioSetData(rows,"loaded pasted CSV");
    if(pasteWrap)pasteWrap.hidden=true;
    cMsg("Loaded "+(rows.length-1)+" row(s) × "+rows[0].length+" column(s).",true);
  });
  if(stEl("csvSampleBtn"))stEl("csvSampleBtn").addEventListener("click",function(){
    if(activeTool&&activeTool.sample){csvStudioSetData(parseCsvText(activeTool.sample),"sample loaded");cMsg("Sample CSV loaded.",true);}
  });
  if(stEl("csvCopyOut"))stEl("csvCopyOut").addEventListener("click",function(){
    var txt=csvSerialize(d.view);
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){cMsg("CSV copied to clipboard.",true);},function(){cMsg("Copy blocked — use Download CSV.",false);});
    else cMsg("Use Download CSV below.",true);
  });
  var fileIn=stEl("csvFile");
  if(fileIn)fileIn.addEventListener("change",function(){
    if(!fileIn.files||!fileIn.files[0])return;var f=fileIn.files[0];fileIn.value="";
    f.text().then(function(t){
      var rows=parseCsvText(t);
      if(!rows.length){cMsg("That file did not parse as CSV.",false);return;}
      csvStudioSetData(rows,"opened "+f.name);
      cMsg("Opened "+f.name+" — "+(rows.length-1)+" rows.",true);
    }).catch(function(e){cMsg("Could not read that file: "+e.message,false);});
  });
  function colIdx(id){var s=stEl(id);return s?parseInt(s.value,10)||0:0;}
  stEl("csvFApply").addEventListener("click",function(){
    var c=colIdx("csvFCol"),op=stEl("csvFOp").value,val=(stEl("csvFVal").value||"").trim().toLowerCase();
    var head=d.rows[0];
    var body=d.rows.slice(1).filter(function(r){
      var v=(r[c]||"").trim(),vl=v.toLowerCase();
      if(op==="contains")return vl.indexOf(val)>=0;
      if(op==="equals")return vl===val;
      if(op==="starts")return vl.indexOf(val)===0;
      if(op==="empty")return v==="";
      if(op==="notempty")return v!=="";
      var n=parseFloat(v),t=parseFloat(val);
      if(isNaN(n)||isNaN(t))return false;
      if(op==="gt")return n>t;if(op==="gte")return n>=t;if(op==="lt")return n<t;if(op==="lte")return n<=t;
      return true;
    });
    d.view=[head].concat(body);
    csvRenderWorkbench("filter applied");
  });
  stEl("csvFClear").addEventListener("click",function(){d.view=d.rows;csvRenderWorkbench("filter cleared");});
  stEl("csvTrim").addEventListener("click",function(){csvPushUndo();d.rows=d.rows.map(function(r){return r.map(function(v){return String(v).trim();});});if(d.view!==d.rows)d.view=d.rows;csvRenderWorkbench("spaces trimmed");});
  stEl("csvDedupe").addEventListener("click",function(){
    csvPushUndo();var seen={},out=[d.rows[0]];
    d.rows.slice(1).forEach(function(r){var k=r.join("");if(!seen[k]){seen[k]=1;out.push(r);}});
    var removed=d.rows.length-out.length;d.rows=out;d.view=out;
    csvRenderWorkbench(removed+" duplicate row(s) removed");
  });
  stEl("csvDropEmpty").addEventListener("click",function(){
    csvPushUndo();var out=[d.rows[0]].concat(d.rows.slice(1).filter(function(r){return r.some(function(v){return String(v).trim()!=="";});}));
    var removed=d.rows.length-out.length;d.rows=out;d.view=out;csvRenderWorkbench(removed+" empty row(s) dropped");
  });
  stEl("csvFill").addEventListener("click",function(){
    csvPushUndo();var fv=stEl("csvFillVal").value;
    d.rows=d.rows.map(function(r,ri){return ri===0?r:r.map(function(v){return String(v).trim()===""?fv:v;});});
    if(d.view!==d.rows)d.view=d.rows;
    csvRenderWorkbench("blanks filled with “"+fv+"”");
  });
  stEl("csvUndo").addEventListener("click",function(){
    var s=d.undoStack.pop();if(!s){cMsg("Nothing to undo in CSV Studio yet.",false);return;}
    d.rows=JSON.parse(s);d.view=d.rows;csvRenderWorkbench("undone");
  });
  stEl("csvRename").addEventListener("click",function(){
    var c=colIdx("csvCCol"),nm=(stEl("csvCName").value||"").trim();if(!nm)return;
    csvPushUndo();d.rows[0][c]=nm;csvRenderWorkbench("column renamed to "+nm);
  });
  stEl("csvSplit").addEventListener("click",function(){
    var c=colIdx("csvCCol"),delim=stEl("csvCDelim").value;
    if(!delim){cMsg("Type the delimiter to split on (e.g. , or ; or /).",false);return;}
    csvPushUndo();
    var maxParts=1;d.rows.slice(1).forEach(function(r){var p=String(r[c]||"").split(delim);if(p.length>maxParts)maxParts=p.length;});
    var head=d.rows[0],base=head[c]||"col";
    var newHead=head.slice(0,c).concat([base+" 1"]).concat(Array.from({length:maxParts-1},function(_,i){return base+" "+(i+2);})).concat(head.slice(c+1));
    d.rows=d.rows.map(function(r,ri){
      if(ri===0)return newHead;
      var parts=String(r[c]||"").split(delim);while(parts.length<maxParts)parts.push("");
      return r.slice(0,c).concat(parts).concat(r.slice(c+1));
    });
    d.view=d.rows;csvRenderWorkbench("column split into "+maxParts);
  });
  stEl("csvDropCol").addEventListener("click",function(){
    var c=colIdx("csvCCol");csvPushUndo();
    d.rows=d.rows.map(function(r){return r.filter(function(_,i){return i!==c;});});
    d.view=d.rows;csvRenderWorkbench("column dropped");
  });
  stEl("csvChartBtn").addEventListener("click",csvDrawChart);
  function dl(name,content,type){dlBlob(new Blob([content],{type:type||"text/plain"}),name);}
  stEl("csvDlCsv").addEventListener("click",function(){dl("data.csv",csvSerialize(d.view),"text/csv");});
  stEl("csvDlJson").addEventListener("click",function(){
    var head=d.view[0],objs=d.view.slice(1).map(function(r){var o={};head.forEach(function(h,i){o[h]=r[i]===undefined?"":r[i];});return o;});
    dl("data.json",JSON.stringify(objs,null,2),"application/json");
  });
  stEl("csvDlSql").addEventListener("click",function(){
    var head=d.view[0],tbl=(stEl("csvTableName").value||"my_table").replace(/[^\w]/g,"_");
    function q(v){if(v===""||v===undefined)return "NULL";if(csvIsNum(String(v)))return String(v);return "'"+String(v).replace(/'/g,"''")+"'";}
    var lines=d.view.slice(1).map(function(r){return "INSERT INTO "+tbl+" ("+head.join(", ")+") VALUES ("+r.map(q).join(", ")+");";});
    dl("data.sql","-- "+lines.length+" rows from CSV Studio\n"+lines.join("\n"),"text/plain");
  });
  if(activeTool&&activeTool.sample){
    csvStudioSetData(parseCsvText(activeTool.sample),"sample loaded");
  }
}

/* ================= JSON STUDIO helpers ================= */
function jsonErrorInfo(text,err){
  var msg=err&&err.message?err.message:String(err);
  var m=/position\s+(\d+)/i.exec(msg),pos=m?parseInt(m[1],10):-1;
  if(pos<0){
    /* fallback: find the first position where parsing a longer prefix stops failing differently */
    pos=text.length;
  }
  var upto=text.slice(0,pos),lines=upto.split("\n");
  return {message:msg.replace(/\s+at position \d+.*$/i,""),line:lines.length,col:lines[lines.length-1].length+1,pos:pos};
}
function jsonPathQuery(obj,path){
  path=(path||"").trim();
  if(!path||path==="$")return [obj];
  var tokens=[],i=0;
  if(path[0]==="$")i=1;
  while(i<path.length){
    if(path[i]==="."){
      if(path[i+1]==="."){tokens.push({t:"rec"});i+=2;}
      else i++;
      var m=/^[A-Za-z0-9_$-]+/.exec(path.slice(i));
      if(m){tokens.push({t:"key",v:m[0]});i+=m[0].length;}
    }else if(path[i]==="["){
      var j=path.indexOf("]",i);if(j<0)throw new Error("Unclosed [ in JSONPath.");
      var inner=path.slice(i+1,j).trim();
      if(inner==="*")tokens.push({t:"wild"});
      else if(/^['"]/.test(inner))tokens.push({t:"key",v:inner.slice(1,-1)});
      else if(/^-?\d+$/.test(inner))tokens.push({t:"idx",v:parseInt(inner,10)});
      else if(inner.indexOf("?(")===0){
        var fm=/@\.([A-Za-z0-9_$-]+)\s*(==|!=|>=|<=|>|<)\s*(.+)\)$/.exec(inner.slice(2));
        if(!fm)throw new Error("Filter not understood — use [?(@.key == value)] with a number or 'quoted string'.");
        var raw=fm[3].trim(),val;
        if(/^['"]/.test(raw))val=raw.slice(1,-1);else if(raw==="true")val=true;else if(raw==="false")val=false;else val=parseFloat(raw);
        tokens.push({t:"filter",k:fm[1],op:fm[2],v:val});
      }
      else throw new Error("Unsupported bracket expression: ["+inner+"]");
      i=j+1;
    }else i++;
  }
  var cur=[obj];
  tokens.forEach(function(tk){
    var next=[];
    cur.forEach(function(node){
      if(tk.t==="key"){if(node&&typeof node==="object"&&tk.v in node)next.push(node[tk.v]);}
      else if(tk.t==="idx"){if(Array.isArray(node)&&node[tk.v]!==undefined)next.push(node[tk.v<0?node.length+tk.v:tk.v]);}
      else if(tk.t==="wild"){if(Array.isArray(node))next=next.concat(node);else if(node&&typeof node==="object")Object.keys(node).forEach(function(k){next.push(node[k]);});}
      else if(tk.t==="rec"){
        next.push(node);
        (function walk(o){if(o&&typeof o==="object")Object.keys(o).forEach(function(k){next.push(o[k]);walk(o[k]);});})(node);
      }
      else if(tk.t==="filter"){
        var items=Array.isArray(node)?node:(node&&typeof node==="object"?[node]:[]);
        items.forEach(function(it){
          if(!it||typeof it!=="object")return;var v=it[tk.k];if(v===undefined)return;
          var ok=false;
          if(tk.op==="==")ok=v===tk.v;else if(tk.op==="!=")ok=v!==tk.v;
          else if(tk.op===">")ok=v>tk.v;else if(tk.op===">=")ok=v>=tk.v;
          else if(tk.op==="<")ok=v<tk.v;else if(tk.op==="<=")ok=v<=tk.v;
          if(ok)next.push(it);
        });
      }
    });
    cur=next;
  });
  return cur;
}
function jsonToYaml(v,ind){
  ind=ind||0;var pad=new Array(ind+1).join("  ");
  function scalar(x){
    if(x===null)return "null";
    if(typeof x==="string"){
      if(x===""||/[:#\[\]{}&*!|>'"%@`,\n]/.test(x)||/^\s|\s$/.test(x)||/^(true|false|null|yes|no|on|off|[-+]?\d)/i.test(x))return JSON.stringify(x);
      return x;
    }
    return String(x);
  }
  if(Array.isArray(v)){
    if(!v.length)return "[]";
    return v.map(function(item){
      if(item&&typeof item==="object"){
        var s=jsonToYaml(item,ind+1);
        return pad+"- "+s.slice((ind+1)*2);
      }
      return pad+"- "+scalar(item);
    }).join("\n");
  }
  if(v&&typeof v==="object"){
    var ks=Object.keys(v);
    if(!ks.length)return "{}";
    return ks.map(function(k){
      var val=v[k];
      if(val&&typeof val==="object")return pad+k+":\n"+jsonToYaml(val,ind+1);
      return pad+k+": "+scalar(val);
    }).join("\n");
  }
  return scalar(v);
}
function jsonToCsvText(obj){
  var rows=null;
  if(Array.isArray(obj)&&obj.length&&obj.every(function(x){return x&&typeof x==="object"&&!Array.isArray(x);}))rows=obj;
  else if(obj&&typeof obj==="object"&&!Array.isArray(obj))rows=[obj];
  if(!rows)throw new Error("CSV conversion needs a JSON array of flat objects (or a single object).");
  var head=[];
  rows.forEach(function(r){Object.keys(r).forEach(function(k){if(head.indexOf(k)<0)head.push(k);});});
  function cell(v){if(v===null||v===undefined)return "";if(typeof v==="object")return JSON.stringify(v);return String(v);}
  return [head.join(",")].concat(rows.map(function(r){return head.map(function(h){return csvCellEsc(cell(r[h]));}).join(",");})).join("\n");
}
function jsonToTs(obj){
  var defs={},counter=0;
  function typeOf(v,name){
    if(v===null)return "null";
    if(Array.isArray(v)){
      if(!v.length)return "unknown[]";
      var ts=v.map(function(x){return typeOf(x,name);});
      var uniq=Array.from(new Set(ts));
      return (uniq.length===1?uniq[0]:uniq.join(" | "))+"[]";
    }
    if(typeof v==="object"){
      var iname=name||("Root"+(counter++||""));
      if(!defs[iname]){
        defs[iname]="building";
        var fields=Object.keys(v).map(function(k){
          var child=typeOf(v[k],k.charAt(0).toUpperCase()+k.slice(1).replace(/[^A-Za-z0-9]/g,""));
          return "  "+(/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k)?k:JSON.stringify(k))+": "+child+";";
        });
        defs[iname]="export interface "+iname+" {\n"+fields.join("\n")+"\n}";
      }
      return iname;
    }
    return typeof v==="number"?"number":typeof v==="boolean"?"boolean":"string";
  }
  var root=typeOf(obj,"Root");
  var out=Object.keys(defs).map(function(k){return defs[k];}).join("\n\n");
  return out+(Array.isArray(obj)?"\n\n// root value type: "+root:"");
}
function jsonSchemaOf(v){
  if(v===null)return {type:"null"};
  if(Array.isArray(v)){
    var s={type:"array"};
    if(v.length)s.items=jsonSchemaOf(v[0]);
    return s;
  }
  if(typeof v==="object"){
    var props={},req=[];
    Object.keys(v).forEach(function(k){props[k]=jsonSchemaOf(v[k]);req.push(k);});
    return {type:"object",properties:props,required:req};
  }
  if(typeof v==="number")return {type:Number.isInteger(v)?"integer":"number"};
  return {type:typeof v};
}
function jsonToSqlText(obj){
  var rows=null;
  if(Array.isArray(obj)&&obj.length&&obj.every(function(x){return x&&typeof x==="object"&&!Array.isArray(x);}))rows=obj;
  else if(obj&&typeof obj==="object"&&!Array.isArray(obj))rows=[obj];
  if(!rows)throw new Error("SQL conversion needs a JSON array of flat objects (or a single object).");
  var head=[];
  rows.forEach(function(r){Object.keys(r).forEach(function(k){if(head.indexOf(k)<0)head.push(k);});});
  function colType(k){
    var vals=rows.map(function(r){return r[k];}).filter(function(v){return v!==null&&v!==undefined;});
    if(vals.every(function(v){return typeof v==="number"&&Number.isInteger(v);}))return "INTEGER";
    if(vals.every(function(v){return typeof v==="number";}))return "DOUBLE";
    if(vals.every(function(v){return typeof v==="boolean";}))return "BOOLEAN";
    return "TEXT";
  }
  function q(v){if(v===null||v===undefined)return "NULL";if(typeof v==="number"||typeof v==="boolean")return String(v);return "'"+String(v).replace(/'/g,"''")+"'";}
  var create="CREATE TABLE data (\n"+head.map(function(h){return "  "+h+" "+colType(h);}).join(",\n")+"\n);";
  var inserts=rows.map(function(r){return "INSERT INTO data ("+head.join(", ")+") VALUES ("+head.map(function(h){return q(r[h]);}).join(", ")+");";});
  return create+"\n\n"+inserts.join("\n");
}
function initJsonStudio(){
  var inpEl=stEl("jsInput"),outEl=stEl("jsOutput"),outWrap=stEl("jsOutWrap"),outLbl=stEl("jsOutLabel"),lastExt="json";
  function jMsg(t,ok){stMsg("jsMsg",t,ok);}
  function parseInput(){
    var inp=(inpEl?inpEl.value:"");
    try{return JSON.parse(inp);}
    catch(e){var info=jsonErrorInfo(inp,e);jMsg("Invalid JSON — "+info.message+" (line "+info.line+", column "+info.col+").",false);var v=stEl("jsValid");if(v)v.textContent="✕ Line "+info.line+", col "+info.col;throw e;}
  }
  function refreshLive(){
    try{
      var o=parseInput();
      var t=stEl("jsonTree");if(t)t.innerHTML=jsonTreeHtml(o);
      var v=stEl("jsValid");if(v)v.textContent="✓ Valid JSON ("+(new Blob([inpEl.value]).size/1024).toFixed(2)+" KB)";
      jMsg("",true);
    }catch(e){}
  }
  function out(text,label,ext){
    lastExt=ext||"txt";
    if(outWrap)outWrap.hidden=false;
    if(outLbl&&label)outLbl.textContent=label;
    if(outEl)outEl.value=text;
  }
  var liveT=null;
  if(inpEl){
    inpEl.value=activeTool&&activeTool.sample?JSON.stringify(JSON.parse(activeTool.sample),null,2):"";
    inpEl.addEventListener("input",function(){if(liveT)clearTimeout(liveT);liveT=setTimeout(refreshLive,180);});
  }
  var jf=stEl("jsFile");
  if(jf)jf.addEventListener("change",function(){
    if(!jf.files||!jf.files[0])return;var f=jf.files[0];jf.value="";
    f.text().then(function(tx){if(inpEl){inpEl.value=tx;refreshLive();jMsg("Loaded "+f.name,true);}});
  });
  if(stEl("jsSampleBtn"))stEl("jsSampleBtn").addEventListener("click",function(){
    if(activeTool&&activeTool.sample&&inpEl){inpEl.value=JSON.stringify(JSON.parse(activeTool.sample),null,2);refreshLive();}
  });
  stEl("jsBeautify").addEventListener("click",function(){try{var o=parseInput(),s=JSON.stringify(o,null,2);if(inpEl)inpEl.value=s;refreshLive();jMsg("Beautified (2-space indent).",true);}catch(e){}});
  stEl("jsMinify").addEventListener("click",function(){try{var raw=inpEl?inpEl.value:"";var m=JSON.stringify(parseInput());out(m,"Minified JSON","json");var b0=new Blob([raw]).size,b1=new Blob([m]).size;jMsg("Minified — "+b0.toLocaleString()+" → "+b1.toLocaleString()+" bytes ("+(b0?Math.max(0,Math.round((1-b1/b0)*100)):0)+"% saved).",true);}catch(e){}});
  stEl("jsSortKeys").addEventListener("click",function(){
    try{
      var o=parseInput();
      function sort(v){if(Array.isArray(v))return v.map(sort);if(v&&typeof v==="object"){var r={};Object.keys(v).sort().forEach(function(k){r[k]=sort(v[k]);});return r;}return v;}
      var s=JSON.stringify(sort(o),null,2);if(inpEl)inpEl.value=s;refreshLive();jMsg("Keys sorted A–Z at every level.",true);
    }catch(e){}
  });
  stEl("jsSchema").addEventListener("click",function(){
    try{var s=Object.assign({"$schema":"http://json-schema.org/draft-07/schema#"},jsonSchemaOf(parseInput()));out(JSON.stringify(s,null,2),"JSON Schema (draft-07)","json");jMsg("JSON Schema generated.",true);}catch(e){}
  });
  stEl("jsPathBtn").addEventListener("click",function(){
    try{
      var o=parseInput(),res=jsonPathQuery(o,stEl("jsPath").value);
      out(res.length===1?JSON.stringify(res[0],null,2):JSON.stringify(res,null,2),"JSONPath Result ("+res.length+")","json");
      jMsg("JSONPath matched "+res.length+" value(s).",true);
    }catch(e){jMsg("JSONPath: "+e.message,false);}
  });
  stEl("jsPath").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();stEl("jsPathBtn").click();}});
  stEl("jsSearch").addEventListener("input",function(){
    var q=this.value.trim().toLowerCase(),tree=stEl("jsonTree");if(!tree)return;
    Array.prototype.forEach.call(tree.querySelectorAll("mark"),function(m){m.replaceWith(document.createTextNode(m.textContent));});
    tree.normalize();
    if(!q)return;
    var walker=document.createTreeWalker(tree,NodeFilter.SHOW_TEXT);
    var hits=[];
    while(walker.nextNode()){if(walker.currentNode.nodeValue.toLowerCase().indexOf(q)>=0)hits.push(walker.currentNode);}
    hits.slice(0,200).forEach(function(node){
      var idx=node.nodeValue.toLowerCase().indexOf(q);
      var span=document.createElement("mark");span.textContent=node.nodeValue.slice(idx,idx+q.length);
      var after=document.createTextNode(node.nodeValue.slice(idx+q.length));
      node.nodeValue=node.nodeValue.slice(0,idx);
      node.parentNode.insertBefore(after,node.nextSibling);
      node.parentNode.insertBefore(span,after);
      var p=span.parentElement;
      while(p&&p!==tree){if(p.tagName==="DETAILS")p.open=true;p=p.parentElement;}
    });
    if(q)jMsg(hits.length?"Found “"+q+"” in "+hits.length+" place(s) in the tree.":"No match for “"+q+"” in the tree.",hits.length>0);
  });
  stEl("jsExpand").addEventListener("click",function(){Array.prototype.forEach.call(stEl("jsonTree").querySelectorAll("details"),function(dd){dd.open=true;});});
  stEl("jsCollapse").addEventListener("click",function(){Array.prototype.forEach.call(stEl("jsonTree").querySelectorAll("details"),function(dd){dd.open=false;});});
  stEl("jsToYaml").addEventListener("click",function(){try{out(jsonToYaml(parseInput()),"YAML Output","yaml");jMsg("Converted to YAML.",true);}catch(e){}});
  stEl("jsToCsv").addEventListener("click",function(){try{out(jsonToCsvText(parseInput()),"CSV Output","csv");jMsg("Converted to CSV.",true);}catch(e){jMsg(e.message,false);}});
  stEl("jsToTs").addEventListener("click",function(){try{out(jsonToTs(parseInput()),"TypeScript Interfaces","ts");jMsg("TypeScript interfaces generated.",true);}catch(e){}});
  stEl("jsToSql").addEventListener("click",function(){try{out(jsonToSqlText(parseInput()),"SQL Table & Inserts","sql");jMsg("SQL CREATE TABLE + INSERTs generated.",true);}catch(e){jMsg(e.message,false);}});
  if(stEl("jsCopyOut"))stEl("jsCopyOut").addEventListener("click",function(){
    var v=(outWrap&&!outWrap.hidden&&outEl&&outEl.value)?outEl.value:(inpEl?inpEl.value:"");
    if(!v)return;
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(function(){jMsg("Copied to clipboard.",true);},function(){jMsg("Copy blocked.",false);});
  });
  if(stEl("jsDlOut"))stEl("jsDlOut").addEventListener("click",function(){
    var v=(outWrap&&!outWrap.hidden&&outEl&&outEl.value)?outEl.value:(inpEl?inpEl.value:"");
    if(!v)return;
    dlBlob(new Blob([v],{type:"text/plain"}),"json-studio."+lastExt);
  });
  refreshLive();
}

/* ================= IMAGE COMPRESSOR (batch workbench) ================= */
function icEncode(img,fmt,quality,maxW){
  var scale=maxW?Math.min(1,maxW/img.width):1;
  var c=document.createElement("canvas");
  c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
  var x=c.getContext("2d");
  if(fmt==="image/jpeg"){x.fillStyle="#ffffff";x.fillRect(0,0,c.width,c.height);}
  x.drawImage(img,0,0,c.width,c.height);
  return new Promise(function(res){c.toBlob(function(b){res(b);},fmt,quality);});
}
function icSpliceExif(origBytes,outBytes){
  try{
    if(origBytes[0]!==0xFF||origBytes[1]!==0xD8)return outBytes;
    var i=2,exif=null;
    while(i+4<origBytes.length){
      if(origBytes[i]!==0xFF)break;
      var marker=origBytes[i+1],len=(origBytes[i+2]<<8)|origBytes[i+3];
      if(marker===0xE1&&origBytes[i+4]===0x45&&origBytes[i+5]===0x78){exif=origBytes.slice(i,i+2+len);break;}
      if(marker===0xDA)break;
      i+=2+len;
    }
    if(!exif)return outBytes;
    var merged=new Uint8Array(2+exif.length+outBytes.length-2);
    merged.set(outBytes.slice(0,2),0);merged.set(exif,2);merged.set(outBytes.slice(2),2+exif.length);
    return merged;
  }catch(e){return outBytes;}
}
function initImgComp(){
  var d={items:[],activeIdx:0,baApi:null,nextId:1};
  var icDropSpan=stEl("icDrop")&&stEl("icDrop").querySelector("span");
  if(icDropSpan)icDropSpan.textContent="JPG, PNG, WebP, GIF, SVG and more \u00b7 add as many as you like \u2014 no count or size limit here \u00b7 nothing leaves your device";
  WIDGET.data.ic=d;
  /* Download-all duplicated above the list for batches (B3a), plus a
     plain-words note at the format choice (GIF/alpha consequences). */
  var infoEl=stEl("icInfo");
  if(infoEl&&infoEl.parentNode&&!stEl("icZipTop")){
    var zipTop=document.createElement("button");
    zipTop.type="button";zipTop.className="act2";zipTop.id="icZipTop";
    zipTop.textContent="Download All ZIP";zipTop.hidden=true;zipTop.disabled=true;
    infoEl.parentNode.insertBefore(zipTop,infoEl);
  }
  var fmtSel=stEl("icFmt");
  if(fmtSel&&fmtSel.parentNode&&!stEl("icFmtNote")){
    var fn=document.createElement("div");
    fn.id="icFmtNote";fn.className="st-note";fn.setAttribute("aria-live","polite");
    fmtSel.parentNode.appendChild(fn);
  }
  function icPct(inB,outB){
    if(!inB||!outB)return "";
    var p=Math.round((1-outB/inB)*100);
    if(p>0)return p+"% smaller";
    if(p<0)return "+"+Math.abs(p)+"% bigger";
    return "same size";
  }
  function icFmtLabel(mime){return mime==="image/jpeg"?"JPG":mime==="image/png"?"PNG":mime==="image/webp"?"WebP":mime==="image/gif"?"GIF":mime==="image/svg+xml"?"SVG":"image";}
  function icSrcMime(f){
    if(f.type&&f.type.indexOf("image/")===0)return f.type;
    var m=String(f.name||"").toLowerCase().match(/\.([a-z0-9]+)$/),ext=m?m[1]:"";
    return ext==="jpg"||ext==="jpeg"?"image/jpeg":ext==="png"?"image/png":ext==="webp"?"image/webp":ext==="gif"?"image/gif":ext==="svg"?"image/svg+xml":"";
  }
  stSlider(stEl("icQualRow"),"ic_quality","Quality",5,100,1,82,"%",function(){icRefreshAll();});
  stSlider(stEl("icTargetRow"),"ic_target","Target size per file",20,4000,10,300," KB",function(){icRefreshAll();});
  function setTargetKb(kb){
    kb=Math.max(20,Math.min(4000,kb));
    var mode=stEl("icMode");if(mode)mode.value="target";
    stEl("icTargetRow").hidden=false;stEl("icQualRow").hidden=true;
    stSetSlider("ic_target",kb);
    var box=stEl("icSizePresets");
    if(box)Array.prototype.forEach.call(box.querySelectorAll("[data-ickb]"),function(b){
      b.classList.toggle("on",parseInt(b.getAttribute("data-ickb"),10)===kb);
    });
    icRefreshAll();
  }
  var sizeBox=stEl("icSizePresets");
  if(sizeBox)Array.prototype.forEach.call(sizeBox.querySelectorAll("[data-ickb]"),function(b){
    b.addEventListener("click",function(){setTargetKb(parseInt(b.getAttribute("data-ickb"),10));});
  });
  if(window.COMPRESS_KB){setTargetKb(window.COMPRESS_KB);window.COMPRESS_KB=0;}
  function fmtFor(f){
    var sel=stEl("icFmt").value;
    if(sel!=="keep")return sel;
    if(f.type==="image/png"||f.type==="image/webp"||f.type==="image/jpeg")return f.type;
    return "image/jpeg";
  }
  function icFmtNote(){
    var fn=stEl("icFmtNote");if(!fn)return;
    var sel=stEl("icFmt").value,parts=[];
    var hasGif=d.items.some(function(it){return icSrcMime(it.file)==="image/gif";});
    var hasAlphaSrc=d.items.some(function(it){return /image\/(png|webp|gif)/.test(icSrcMime(it.file));});
    if(hasGif)parts.push("Animated GIFs become a still picture (first frame only) \u2014 animation is not kept.");
    if(sel==="image/jpeg"&&hasAlphaSrc)parts.push("Transparent areas become white in JPEG.");
    if(sel==="keep"&&hasGif)parts.push("GIF has no compressed-still form here, so GIFs are saved as JPG.");
    if(sel==="image/png")parts.push("PNG is lossless \u2014 photos usually get much bigger. WebP or JPEG is smaller for photos.");
    fn.textContent=parts.join(" ");
  }
  function updateCompare(){
    var wrap=stEl("icCompareWrap"),meta=stEl("icCompareMeta");
    if(!wrap)return;
    var it=d.items[d.activeIdx];
    if(!it||!it.out||!it.outUrl){
      wrap.hidden=true;if(meta)meta.hidden=true;d.baApi=null;return;
    }
    var pctTxt=icPct(it.file.size,it.out.size);
    var badge=/smaller/.test(pctTxt)?"-"+pctTxt.replace("% smaller","%"):pctTxt.replace(" bigger","");
    var bLbl="Original \u00b7 "+stFmtBytes(it.file.size);
    var aLbl="Compressed \u00b7 "+stFmtBytes(it.out.size)+" ("+badge+")";
    if(meta){
      meta.hidden=false;
      meta.textContent="Inspecting: "+it.file.name+" ("+(it.img?it.img.width+"\u00d7"+it.img.height:"")+") \u2014 "+stFmtBytes(it.file.size)+" \u2192 "+stFmtBytes(it.out.size)+" ("+pctTxt+")"+
        (it.out.size>=it.file.size?" \u2014 already optimised; keeping your original is the better download.":"");
    }
    wrap.hidden=false;
    if(d.baApi&&wrap.firstChild)d.baApi.update(it.url,it.outUrl,{beforeLabel:bLbl,afterLabel:aLbl});
    else if(typeof window.stBeforeAfter==="function")d.baApi=window.stBeforeAfter(wrap,it.url,it.outUrl,{beforeLabel:bLbl,afterLabel:aLbl,maxHeight:420});
  }
  function compressOne(it){
    if(!it.img||d.items.indexOf(it)<0)return;
    var gen=(it._gen=(it._gen||0)+1);
    var fmt=fmtFor(it.file);
    var maxW=parseInt(stEl("icWidth").value,10)||0;
    var mode=stEl("icMode").value;
    var keepExif=stEl("icExif").checked&&fmt==="image/jpeg"&&it.file.type==="image/jpeg";
    /* Clear the stale result/download/summary while reprocessing, so an
       old file is never staged as if it were the new result. */
    it.busy=true;it.progress=0;it.note="";
    if(it.outUrl)URL.revokeObjectURL(it.outUrl);
    it.out=null;it.outUrl=null;
    if(d.items[d.activeIdx]===it&&typeof clearDlBar==="function")clearDlBar();
    icRenderList();
    var warns=[];
    if(icSrcMime(it.file)==="image/gif"){
      if(typeof spGifFrames==="function")spGifFrames(it.file).then(function(fr){
        if(fr>1&&it._gen===gen){it.warnGif=true;icRenderList();}
      });
      warns.push("GIF \u2192 still "+icFmtLabel(fmt)+" (animation not kept)");
    }
    if(fmt==="image/jpeg"&&typeof spAlphaOf==="function"&&spAlphaOf(it.file,it.img))
      warns.push("transparency flattened onto white");
    it.warns=warns;
    function alive(){return it._gen===gen&&d.items.indexOf(it)>=0;}
    function finish(blob,note){
      if(!alive())return;
      it.busy=false;it.progress=100;
      if(!blob){it.out=null;it.note="could not be compressed in this browser";icRenderList();return;}
      var done=function(bytes){
        if(!alive())return;
        if(it.outUrl)URL.revokeObjectURL(it.outUrl);
        it.out=new Blob([bytes],{type:fmt});it.outUrl=URL.createObjectURL(it.out);it.note=note||"";
        icRenderList();
        var ext=(it.out.type.split("/")[1]||"jpg").replace("jpeg","jpg");
        if(d.items[d.activeIdx]===it)dlBlob(it.out,it.file.name.replace(/\.[^.]+$/,"")+"-compressed."+ext);
      };
      if(keepExif){
        Promise.all([it.file.arrayBuffer(),blob.arrayBuffer()]).then(function(ab){
          done(icSpliceExif(new Uint8Array(ab[0]),new Uint8Array(ab[1])));
        }).catch(function(){done(null);});
      }else blob.arrayBuffer().then(function(ab){done(new Uint8Array(ab));});
    }
    function setProgress(p){
      it.progress=Math.max(0,Math.min(100,Math.round(p)));
      var bar=stEl("icProg-"+it.id);
      if(bar){bar.hidden=false;var fill=bar.querySelector("i");if(fill)fill.style.width=it.progress+"%";}
      var lbl=stEl("icProgLbl-"+it.id);
      if(lbl)lbl.textContent="compressing\u2026 "+it.progress+"%";
    }
    if(mode==="target"){
      /* Bounded search: quality binary-search per dimension step, then
         downscale steps. Always terminates (encode + time budgets) and
         never labels an over-target result as under target. */
      var targetKb=parseFloat(stEl("ic_target").value)||300;
      var target=targetKb*1024;
      var scales=[1,0.85,0.7,0.55,0.42,0.32,0.24,0.18,0.13];
      var encodes=0,MAX_ENC=34,deadline=Date.now()+25000;
      var smallest=null,smallestNote="";
      function effMaxW(scale){
        var w=Math.max(16,Math.floor(it.img.width*scale));
        return maxW?Math.min(maxW,w):w;
      }
      function dimsNote(scale){
        if(scale>=1&&!maxW)return "";
        var w=effMaxW(scale),h=Math.max(1,Math.round(it.img.height*(w/it.img.width)));
        return " \u00b7 resized to "+w+"\u00d7"+h;
      }
      function tryScale(si){
        if(!alive())return;
        if(si>=scales.length||encodes>=MAX_ENC||Date.now()>deadline){
          if(smallest)finish(smallest,"couldn\u2019t reach "+targetKb+" KB \u2014 closest is "+stFmtBytes(smallest.size)+smallestNote);
          else finish(null);
          return;
        }
        var scale=scales[si],mw=effMaxW(scale);
        setProgress(5+si*(90/scales.length));
        if(fmt==="image/png"){
          encodes++;
          icEncode(it.img,fmt,undefined,mw).then(function(b){
            if(!alive())return;
            if(!b){tryScale(si+1);return;}
            if(!smallest||b.size<smallest.size){smallest=b;smallestNote=dimsNote(scale);}
            if(b.size<=target)finish(b,"lossless PNG \u00b7 under "+targetKb+" KB target"+dimsNote(scale));
            else tryScale(si+1);
          });
          return;
        }
        /* First check the floor: if quality 5 is already over target at
           this size, smaller dimensions are the only way down. */
        encodes++;
        icEncode(it.img,fmt,0.05,mw).then(function(floorB){
          if(!alive())return;
          if(!floorB){tryScale(si+1);return;}
          if(!smallest||floorB.size<smallest.size){smallest=floorB;smallestNote=" at quality 5"+dimsNote(scale);}
          if(floorB.size>target){tryScale(si+1);return;}
          var lo=6,hi=100,best=floorB,bestQ=5;
          (function step(){
            if(!alive())return;
            if(lo>hi||encodes>=MAX_ENC||Date.now()>deadline){
              finish(best,"quality "+bestQ+" \u00b7 under "+targetKb+" KB target"+dimsNote(scale));
              return;
            }
            var mid=Math.round((lo+hi)/2);
            encodes++;
            setProgress(5+si*(90/scales.length)+(encodes/MAX_ENC)*10);
            icEncode(it.img,fmt,mid/100,mw).then(function(b){
              if(!alive())return;
              if(!b){finish(best,"quality "+bestQ+" \u00b7 under "+targetKb+" KB target"+dimsNote(scale));return;}
              if(b.size<=target){best=b;bestQ=mid;lo=mid+1;}else hi=mid-1;
              step();
            });
          })();
        });
      }
      tryScale(0);
    }else{
      var q=parseFloat(stEl("ic_quality").value)/100;
      setProgress(40);
      icEncode(it.img,fmt,q,maxW).then(function(b){finish(b,"quality "+Math.round(q*100));});
    }
  }
  function icRefreshAll(){d.items.forEach(function(it){if(it.img&&!it.error)compressOne(it);});}
  d._refresh=icRefreshAll;
  function icRenderList(){
    var box=stEl("icList");if(!box)return;box.innerHTML="";
    if(d.activeIdx>=d.items.length)d.activeIdx=Math.max(0,d.items.length-1);
    var totIn=0,totOut=0,inDone=0,done=0,busy=0;
    d.items.forEach(function(it,idx){
      totIn+=it.file.size;
      if(it.out){totOut+=it.out.size;inDone+=it.file.size;done++;}
      if(it.busy)busy++;
      var row=document.createElement("div");row.className="st-frow"+(idx===d.activeIdx?" active-row":"");
      row.style.cursor="pointer";
      row.addEventListener("click",function(e){
        if(e.target&&e.target.tagName==="BUTTON")return;
        d.activeIdx=idx;icRenderList();
        if(it.out){var ext=(it.out.type.split("/")[1]||"jpg").replace("jpeg","jpg");dlBlob(it.out,it.file.name.replace(/\.[^.]+$/,"")+"-compressed."+ext);}
      });
      var im=document.createElement("img");im.src=it.url;im.alt="";
      var grow=document.createElement("div");grow.className="grow";
      var srcLbl=icFmtLabel(icSrcMime(it.file));
      var chip='<span class="dchip" style="padding:1px 8px;font-size:.72rem">'+srcLbl+(it.out?" \u2192 "+icFmtLabel(it.out.type):"")+"</span> ";
      var status;
      if(it.error)status=" \u2192 <b>couldn\u2019t be read as an image</b> \u2014 remove it and try a different copy, ideally JPG or PNG.";
      else if(it.out){
        status=" \u2192 <b>"+stFmtBytes(it.out.size)+"</b> ("+icPct(it.file.size,it.out.size)+")"+(it.note?" \u00b7 "+esc(it.note):"");
        if(it.out.size>=it.file.size)status+="<br><b>Already optimised</b> \u2014 the compressed copy is not smaller, so keep your original.";
      }
      else if(it.busy)status=' \u2192 <span id="icProgLbl-'+it.id+'">compressing\u2026 '+(it.progress||0)+'%</span>';
      else status=" \u2192 waiting\u2026";
      var warnTxt=(it.warns&&it.warns.length)?"<br>"+esc(it.warns.join(" \u00b7 ")):"";
      grow.innerHTML=chip+"<b>"+esc(it.file.name)+"</b><br>"+(it.img?it.img.width+"\u00d7"+it.img.height+" \u00b7 ":"")+stFmtBytes(it.file.size)+status+warnTxt;
      if(it.busy){
        var bar=document.createElement("div");bar.className="dz-progress";bar.id="icProg-"+it.id;
        bar.innerHTML='<i style="width:'+(it.progress||0)+'%"></i>';
        grow.appendChild(bar);
      }
      if(it.error)im.style.display="none";
      row.appendChild(im);row.appendChild(grow);
      if(it.out&&it.out.size>=it.file.size){
        var orig=document.createElement("button");orig.type="button";orig.className="act2";
        orig.textContent="\u2b07 Keep original";
        orig.title="Download your original file unchanged \u2014 it is already the smaller one";
        orig.addEventListener("click",function(e){
          e.stopPropagation();
          var a=document.createElement("a");a.href=it.url;a.download=it.file.name;
          document.body.appendChild(a);a.click();a.remove();
        });
        row.appendChild(orig);
      }
      if(it.out){
        var dl=document.createElement("button");dl.type="button";dl.className="act2";dl.textContent="\u2b07 Download";
        dl.addEventListener("click",function(e){
          e.stopPropagation();
          var ext=(it.out.type.split("/")[1]||"jpg").replace("jpeg","jpg");
          var outName=it.file.name.replace(/\.[^.]+$/,"")+"-compressed."+ext;
          dlBlob(it.out,outName);
          var a=document.createElement("a");a.href=it.outUrl;a.download=outName;document.body.appendChild(a);a.click();a.remove();
        });
        row.appendChild(dl);
      }
      var rm=document.createElement("button");rm.type="button";rm.className="act2";
      rm.textContent=it.busy?"\u2715 Cancel":"\u2715";
      rm.setAttribute("aria-label",(it.busy?"Cancel and remove ":"Remove ")+it.file.name);
      rm.addEventListener("click",function(e){
        e.stopPropagation();
        it._gen=(it._gen||0)+1;it.busy=false;
        d.items.splice(idx,1);
        if(it.outUrl)URL.revokeObjectURL(it.outUrl);
        icRenderList();
      });
      row.appendChild(rm);
      box.appendChild(row);
    });
    var failed=d.items.filter(function(it){return it.error;}).length;
    var readable=d.items.length-failed;
    stEl("icZip").disabled=done===0;
    var zipTop=stEl("icZipTop");
    if(zipTop){zipTop.hidden=d.items.length<2;zipTop.disabled=done===0;}
    stEl("icAll").disabled=readable===0;
    stEl("icInfo").textContent=d.items.length?d.items.length+(d.items.length===1?" image":" images")+" \u00b7 "+stFmtBytes(totIn)+" in"+(done?" \u00b7 "+stFmtBytes(totOut)+" out":"")+(busy?" \u00b7 compressing "+busy+" of "+readable+"\u2026":""):"No images yet \u2014 drop one or more above.";
    var summary;
    if(readable===0)summary="Add an image first \u2014 Compress all becomes available once one is queued.";
    else if(busy)summary="Compressing\u2026 "+done+" of "+readable+" done"+(failed?" \u00b7 "+failed+" couldn\u2019t be read":"")+".";
    else if(done){
      var totPct=inDone?Math.round((1-totOut/inDone)*100):0;
      summary=done+" of "+readable+" compressed"+(failed?" \u00b7 "+failed+" couldn\u2019t be read":"")+
        (totPct>0?" \u2014 total saving "+totPct+"%":totPct<0?" \u2014 total +"+Math.abs(totPct)+"% bigger than the originals (keep the originals)":" \u2014 same total size as the originals");
    }else summary="";
    stEl("icSummary").textContent=summary;
    icFmtNote();
    updateCompare();
    icRenderNext(done);
  }
  function icRenderNext(done){
    var sum=stEl("icSummary");if(!sum||!sum.parentNode)return;
    var it=d.items[d.activeIdx];
    var sig=done+"|"+(it&&it.out?it.file.name+"|"+it.out.size:"");
    if(d._nextSig===sig)return;
    d._nextSig=sig;
    var row=sum.parentNode.querySelector(":scope > .sp-widget-next");
    if(!done||!it||!it.out){if(row)row.innerHTML="";return;}
    var ext=(it.out.type.split("/")[1]||"jpg").replace("jpeg","jpg");
    var outName=it.file.name.replace(/\.[^.]+$/,"")+"-compressed."+ext;
    spWidgetNext(sum,it.out,outName,(typeof SP2_NEXT!=="undefined"&&SP2_NEXT["image-compress"])||[],
      function(){
        d.items.forEach(function(x){x._gen=(x._gen||0)+1;if(x.url)URL.revokeObjectURL(x.url);if(x.outUrl)URL.revokeObjectURL(x.outUrl);});
        d.items=[];d.activeIdx=0;d._nextSig="";
        if(typeof clearDlBar==="function")clearDlBar();
        icRenderList();
        stMsg("icMsg","Cleared \u2014 drop the next images to compress.",true);
      },"Compress other images");
  }
  function addFiles(files){
    var startLen=d.items.length,rejected=[];
    Array.prototype.forEach.call(files,function(f){
      if(f.size===0){rejected.push("\u201c"+f.name+"\u201d is empty (0 bytes), so it wasn\u2019t added.");return;}
      if(f.type.indexOf("image/")!==0&&!/\.(jpe?g|png|gif|webp|bmp|svg|avif)$/i.test(f.name)){
        rejected.push("\u201c"+f.name+"\u201d isn\u2019t an image \u2014 this tool needs Images (JPG, PNG, WebP and more), so it wasn\u2019t added.");return;
      }
      var it={id:d.nextId++,file:f,url:URL.createObjectURL(f),img:null,out:null,outUrl:null,note:"",error:false,busy:true,progress:5,warns:[]};
      d.items.push(it);
      var check=(typeof spMagicOk==="function")?spMagicOk(f):Promise.resolve(true);
      check.then(function(ok){
        if(!ok)throw new Error("damaged");
        return stLoadImage(f);
      }).then(function(im){if(d.items.indexOf(it)<0)return;it.img=im;compressOne(it);}).catch(function(){
        it.error=true;it.busy=false;icRenderList();
        stMsg("icMsg","\u201c"+f.name+"\u201d couldn\u2019t be opened as an image here \u2014 it may be damaged, renamed, or a format this browser can\u2019t read (like HEIC). It\u2019s marked in the list; remove it and try a JPG or PNG copy.",false);
      });
    });
    if(rejected.length)stMsg("icMsg",rejected.slice(0,3).join(" ")+(rejected.length>3?" And "+(rejected.length-3)+" more file(s) weren\u2019t added.":""),false);
    if(d.items.length>startLen)d.activeIdx=startLen;
    icRenderList();
  }
  var fi=stEl("icFile"),dropEl=stEl("icDrop");
  fi.addEventListener("change",function(){if(fi.files&&fi.files.length)addFiles(fi.files);fi.value="";});
  if(dropEl){
    dropEl.addEventListener("dragover",function(e){e.preventDefault();dropEl.classList.add("over");});
    dropEl.addEventListener("dragleave",function(){dropEl.classList.remove("over");});
    dropEl.addEventListener("drop",function(e){e.preventDefault();dropEl.classList.remove("over");if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length)addFiles(e.dataTransfer.files);});
  }
  stWireDropPaste(stEl("icList"),null,function(f){addFiles([f]);});
  if(typeof window.registerHandoffHandler==="function")window.registerHandoffHandler("image-compress",function(f){addFiles([f]);});
  if(stEl("icDemo"))stEl("icDemo").addEventListener("click",function(){
    var c=document.createElement("canvas");c.width=1600;c.height=1000;var x=c.getContext("2d");
    var g=x.createLinearGradient(0,0,1600,1000);g.addColorStop(0,"#1e3a8a");g.addColorStop(0.5,"#f2517c");g.addColorStop(1,"#ffcf4d");
    x.fillStyle=g;x.fillRect(0,0,1600,1000);
    for(var i=0;i<180;i++){x.fillStyle="rgba(255,255,255,"+(0.08+(i%5)*0.04)+")";x.beginPath();x.arc((i*137)%1600,(i*97)%1000,14+(i%45),0,7);x.fill();}
    x.fillStyle="#ffffff";x.font="900 72px Inter,sans-serif";x.fillText("Stackpile Sample Photo",80,140);
    c.toBlob(function(b){addFiles([new File([b],"sample-photo.jpg",{type:"image/jpeg"})]);},"image/jpeg",0.98);
  });
  var dimBox=stEl("icDimPresets");
  if(dimBox){
    Array.prototype.forEach.call(dimBox.querySelectorAll("[data-icw]"),function(b){
      b.addEventListener("click",function(){
        Array.prototype.forEach.call(dimBox.querySelectorAll("[data-icw]"),function(x){x.classList.remove("on");});
        b.classList.add("on");
        stEl("icWidth").value=b.getAttribute("data-icw")||"";
        icRefreshAll();
      });
    });
  }
  stEl("icMode").addEventListener("change",function(){
    var t=this.value==="target";
    stEl("icTargetRow").hidden=!t;stEl("icQualRow").hidden=t;icRefreshAll();
  });
  ["icFmt","icWidth","icExif"].forEach(function(id){var el=stEl(id);if(el)el.addEventListener("change",icRefreshAll);});
  stEl("icAll").addEventListener("click",icRefreshAll);
  function icZipAll(){
    if(typeof JSZip==="undefined"){stMsg("icMsg","The ZIP engine didn't load \u2014 reload the page.",false);return;}
    var zip=new JSZip(),used={},inside=0;
    d.items.forEach(function(it){
      if(!it.out)return;
      var ext=(it.out.type.split("/")[1]||"jpg").replace("jpeg","jpg");
      var name=it.file.name.replace(/\.[^.]+$/,"")+"-compressed."+ext;
      if(typeof spDedupeName==="function")name=spDedupeName(name,used);
      else{if(used[name])name=name.replace(/(\.[^.]+)$/,"-2$1");used[name]=1;}
      zip.file(name,it.out);inside++;
    });
    if(!inside){stMsg("icMsg","Nothing to put in a ZIP yet \u2014 compress an image first.",false);return;}
    zip.generateAsync({type:"blob"}).then(function(b){
      dlBlob(b,"compressed-images.zip");
      var failed=d.items.filter(function(it){return it.error;}).length;
      stMsg("icMsg","ZIP ready \u2014 "+inside+" of "+d.items.length+" images inside"+(failed?"; "+failed+" couldn\u2019t be read and "+(failed===1?"is":"are")+" not included":"")+". Tap Download in the Download bar to save it.",true);
    });
  }
  icRenderList();
  stEl("icZip").addEventListener("click",icZipAll);
  if(stEl("icZipTop"))stEl("icZipTop").addEventListener("click",icZipAll);
}

/* ================= IMAGE REDACTION STUDIO (interactive canvas) ================= */
function initRedactStudio(){
  var d={img:null,name:"",boxes:[],mode:"black",strength:16,drag:null,draft:null};
  WIDGET.data.rs=d;
  var cv=stEl("rsCanvas"),ctx=cv.getContext("2d");
  stSlider(stEl("rsStrengthRow"),"rs_str","Blur / Pixel size",6,40,2,16,"px",function(v){d.strength=v;draw();});
  Array.prototype.forEach.call(document.querySelectorAll("[data-rsmode]"),function(b){
    b.addEventListener("click",function(){
      Array.prototype.forEach.call(document.querySelectorAll("[data-rsmode]"),function(x){x.classList.remove("on");});
      b.classList.add("on");d.mode=b.getAttribute("data-rsmode")||"black";draw();
    });
  });
  function applyBox(targetCtx,srcCanvas,box,scale){
    var w=srcCanvas.width,h=srcCanvas.height;
    var x0=Math.round(Math.min(box.x,box.x2)*w),y0=Math.round(Math.min(box.y,box.y2)*h);
    var bw=Math.round(Math.abs(box.x2-box.x)*w),bh=Math.round(Math.abs(box.y2-box.y)*h);
    if(bw<2||bh<2)return;
    if(box.mode==="black"){
      targetCtx.fillStyle="#000000";targetCtx.fillRect(x0,y0,bw,bh);
    }else if(box.mode==="pixelate"){
      var px=Math.max(4,Math.round((box.strength||16)*scale));
      var tw=Math.max(1,Math.round(bw/px)),th=Math.max(1,Math.round(bh/px));
      var tmp=document.createElement("canvas");tmp.width=tw;tmp.height=th;
      tmp.getContext("2d").drawImage(srcCanvas,x0,y0,bw,bh,0,0,tw,th);
      targetCtx.save();targetCtx.imageSmoothingEnabled=false;
      targetCtx.drawImage(tmp,0,0,tw,th,x0,y0,bw,bh);
      targetCtx.restore();
    }else{
      /* Heavy Blur: downscale + blur + draw back so edges cannot leak original detail */
      var rad=Math.max(6,Math.round((box.strength||16)*scale));
      var tw2=Math.max(1,Math.round(bw/Math.max(4,rad*0.75))),th2=Math.max(1,Math.round(bh/Math.max(4,rad*0.75)));
      var tmp2=document.createElement("canvas");tmp2.width=tw2;tmp2.height=th2;
      tmp2.getContext("2d").drawImage(srcCanvas,x0,y0,bw,bh,0,0,tw2,th2);
      targetCtx.save();targetCtx.beginPath();targetCtx.rect(x0,y0,bw,bh);targetCtx.clip();
      try{targetCtx.filter="blur("+Math.max(4,Math.round(rad*0.6))+"px)";}catch(e){}
      targetCtx.drawImage(tmp2,0,0,tw2,th2,x0,y0,bw,bh);
      targetCtx.restore();
    }
  }
  function renderOut(fullRes){
    var sc=fullRes?1:Math.min(1,1100/Math.max(d.img.width,d.img.height));
    var out=document.createElement("canvas");
    out.width=Math.max(1,Math.round(d.img.width*sc));out.height=Math.max(1,Math.round(d.img.height*sc));
    var ox=out.getContext("2d");ox.drawImage(d.img,0,0,out.width,out.height);
    var srcSnap=document.createElement("canvas");srcSnap.width=out.width;srcSnap.height=out.height;
    srcSnap.getContext("2d").drawImage(out,0,0);
    d.boxes.forEach(function(b){applyBox(ox,srcSnap,b,sc);});
    if(!fullRes&&d.draft){
      applyBox(ox,srcSnap,d.draft,sc);
      ox.save();ox.strokeStyle="#f2517c";ox.lineWidth=2.5;ox.setLineDash([6,4]);
      ox.strokeRect(Math.min(d.draft.x,d.draft.x2)*out.width,Math.min(d.draft.y,d.draft.y2)*out.height,Math.abs(d.draft.x2-d.draft.x)*out.width,Math.abs(d.draft.y2-d.draft.y)*out.height);
      ox.restore();
    }
    return out;
  }
  function rsCoverage(){
    var area=0,counts={black:0,blur:0,pixelate:0};
    d.boxes.forEach(function(b){
      area+=Math.abs(b.x2-b.x)*Math.abs(b.y2-b.y);
      if(counts[b.mode]!=null)counts[b.mode]++;
    });
    return {pct:Math.min(100,Math.round(area*1000)/10),counts:counts};
  }
  function rsInvalidate(){
    if(!d.exported)return;
    d.exported=false;
    if(typeof clearDlBar==="function")clearDlBar();
    var m=stEl("rsMsg");
    if(m&&m.parentNode){var row=m.parentNode.querySelector(":scope > .sp-widget-next");if(row)row.innerHTML="";}
    stMsg("rsMsg","Boxes changed since the last export — the earlier download was removed so it can’t be shared by mistake. Export again when the boxes are right.",false);
  }
  function draw(){
    var cnt=stEl("rsCount");
    var exp=stEl("rsExport"),cpy=stEl("rsCopy");
    var canExport=!!d.img&&d.boxes.length>0;
    if(exp)exp.disabled=!canExport;
    if(cpy)cpy.disabled=!canExport;
    if(cnt){
      if(!d.img)cnt.textContent="0 redaction boxes. Load an image, then drag directly on it to mask sensitive areas.";
      else if(!d.boxes.length)cnt.textContent="0 redaction boxes — draw at least one box before exporting. Export stays off until then, so an untouched original can never be shared as “redacted”.";
      else{
        var cov=rsCoverage(),parts=[];
        if(cov.counts.black)parts.push(cov.counts.black+" blackout");
        if(cov.counts.blur)parts.push(cov.counts.blur+" blur");
        if(cov.counts.pixelate)parts.push(cov.counts.pixelate+" pixelate");
        cnt.textContent=d.boxes.length+" redaction box(es) ("+parts.join(", ")+") covering about "+cov.pct+"% of the image. Drag to add more; Undo removes the last box."
          +((cov.counts.blur||cov.counts.pixelate||d.mode!=="black")?" For secrets, blackout is safest — blur/pixelate at low strength can sometimes be partly reversed.":"");
      }
    }
    if(!d.img){
      cv.width=880;cv.height=520;ctx.fillStyle="#efe6d4";ctx.fillRect(0,0,880,520);
      ctx.fillStyle="#7d6c57";ctx.font="700 22px Inter,sans-serif";ctx.textAlign="center";
      ctx.fillText("Choose an image or click Try a demo receipt",440,248);
      ctx.font="15px Inter,sans-serif";ctx.fillText("Click & drag directly on the image to draw Blackout, Blur, or Pixelate boxes.",440,280);
      return;
    }
    var out=renderOut(false);
    cv.width=out.width;cv.height=out.height;ctx.drawImage(out,0,0);
  }
  function loadFile(f){
    stLoadImage(f).then(function(im){
      d.img=im;d.name=f.name||"image.png";d.boxes=[];d.draft=null;d.exported=false;
      var info=stEl("rsInfo");if(info)info.textContent=d.name+" · "+im.width+"×"+im.height;
      stMsg("rsMsg","Loaded "+d.name+" — drag across any sensitive region to redact it.",true);
      draw();
    }).catch(function(e){stMsg("rsMsg",e.message,false);});
  }
  stWireDropPaste(cv.parentNode,stEl("rsFile"),loadFile);
  if(typeof window.registerHandoffHandler==="function")window.registerHandoffHandler("image-redaction-studio",loadFile);
  if(stEl("rsDemo"))stEl("rsDemo").addEventListener("click",function(){
    var c=document.createElement("canvas");c.width=1000;c.height=640;var x=c.getContext("2d");
    x.fillStyle="#fffdf7";x.fillRect(0,0,1000,640);
    x.fillStyle="#26190e";x.fillRect(0,0,1000,84);
    x.fillStyle="#fff";x.font="800 28px Inter,sans-serif";x.fillText("ACME CLOUD — PAYMENT RECEIPT",36,52);
    x.fillStyle="#26190e";x.font="700 22px 'IBM Plex Mono',monospace";
    [["Customer:","Asha Verma"],["Email:","asha.verma@acme-corp.internal"],["Card:","4532 •••• •••• 8841  (CVV 942)"],["Account ID:","ACCT-9928-4410-SECRET"],["Amount Paid:","$1,240.00 USD"]].forEach(function(r,i){
      x.fillStyle="#7d6c57";x.fillText(r[0],48,165+i*76);
      x.fillStyle="#26190e";x.fillText(r[1],280,165+i*76);
    });
    c.toBlob(function(b){loadFile(new File([b],"demo-receipt.png",{type:"image/png"}));},"image/png");
  });
  cv.addEventListener("pointerdown",function(e){
    if(!d.img)return;
    e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(err){}
    var p=stCanvasPos(e,cv);
    d.drag=true;d.draft={x:p.x,y:p.y,x2:p.x,y2:p.y,mode:d.mode,strength:d.strength};
    draw();
  });
  cv.addEventListener("pointermove",function(e){
    if(!d.drag||!d.draft)return;
    var p=stCanvasPos(e,cv);d.draft.x2=p.x;d.draft.y2=p.y;draw();
  });
  function endBox(){
    if(!d.drag||!d.draft)return;
    if(Math.abs(d.draft.x2-d.draft.x)>0.005&&Math.abs(d.draft.y2-d.draft.y)>0.005){d.boxes.push(d.draft);rsInvalidate();}
    d.drag=false;d.draft=null;draw();
  }
  cv.addEventListener("pointerup",endBox);
  cv.addEventListener("pointercancel",endBox);
  stEl("rsUndo").addEventListener("click",function(){if(d.boxes.pop())rsInvalidate();draw();});
  stEl("rsClear").addEventListener("click",function(){if(d.boxes.length)rsInvalidate();d.boxes=[];draw();});
  function onRsKey(e){
    if(!activeTool||activeTool.id!=="image-redaction-studio")return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();if(d.boxes.pop())rsInvalidate();draw();}
  }
  document.addEventListener("keydown",onRsKey);
  WIDGET.stops.push(function(){document.removeEventListener("keydown",onRsKey);});
  stEl("rsExport").addEventListener("click",function(){
    if(!d.img){stMsg("rsMsg","Load an image first.",false);return;}
    if(!d.boxes.length){stMsg("rsMsg","Nothing is redacted yet — draw at least one box first. Exporting now would share the untouched original, so it is blocked.",false);return;}
    var out=renderOut(true);
    out.toBlob(function(blob){
      if(!blob){stMsg("rsMsg","Could not export PNG.",false);return;}
      var outName=(d.name||"image").replace(/\.[^.]+$/,"")+"-redacted.png";
      dlBlob(blob,outName);
      d.exported=true;
      stMsg("rsMsg","Exported "+outName+" ("+out.width+"×"+out.height+" · "+stFmtBytes(blob.size)+") with "+d.boxes.length+" permanent redaction(s) covering about "+rsCoverage().pct+"% of the image — those pixels are destroyed in the file, not hidden. Tap Download below to save it.",true);
      spWidgetNext(stEl("rsMsg"),blob,outName,(typeof SP2_NEXT!=="undefined"&&SP2_NEXT["image-redaction-studio"])||[],
        function(){var fi=stEl("rsFile");if(fi)fi.click();},"Redact another image");
    },"image/png");
  });
  if(stEl("rsCopy"))stEl("rsCopy").addEventListener("click",function(){
    if(!d.img){stMsg("rsMsg","Load an image first.",false);return;}
    if(!d.boxes.length){stMsg("rsMsg","Nothing is redacted yet — draw at least one box first. Copying now would share the untouched original, so it is blocked.",false);return;}
    var out=renderOut(true);
    out.toBlob(function(blob){
      if(!blob)return;
      if(navigator.clipboard&&navigator.clipboard.write&&typeof ClipboardItem!=="undefined"){
        navigator.clipboard.write([new ClipboardItem({"image/png":blob})]).then(function(){stMsg("rsMsg","Redacted PNG copied to clipboard!",true);},function(){stMsg("rsMsg","Clipboard blocked — staged in Download bar.",false);dlBlob(blob,(d.name||"image").replace(/\.[^.]+$/,"")+"-redacted.png");});
      }else{dlBlob(blob,(d.name||"image").replace(/\.[^.]+$/,"")+"-redacted.png");}
    },"image/png");
  });
  draw();
}

/* ================= REGEX TESTER (live) ================= */
var RX_LIB={email:"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}",url:"https?://[^\\s/$.?#].[^\\s]*",ipv4:"\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b",date:"\\b\\d{4}-\\d{2}-\\d{2}\\b",time:"\\b([01]\\d|2[0-3]):[0-5]\\d\\b",hex:"#[0-9a-fA-F]{3,8}\\b",uuid:"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}",kv:"(\\w+)=([^\\s]+)",words:"\\b\\w+\\b",phone:"\\+?[\\d][\\d\\s-]{7,}\\d",html:"<[^>]+>",camel:"\\b[a-z]+(?:[A-Z][a-z]*)+\\b"};
function rxFlags(){
  var f="";
  if(stEl("rxFg")&&stEl("rxFg").checked)f+="g";
  if(stEl("rxFi")&&stEl("rxFi").checked)f+="i";
  if(stEl("rxFm")&&stEl("rxFm").checked)f+="m";
  if(stEl("rxFs")&&stEl("rxFs").checked)f+="s";
  if(stEl("rxFu")&&stEl("rxFu").checked)f+="u";
  return f||"";
}
function rxMatchLine(m,n){
  var parts=["Match "+n+": \""+m[0]+"\" @ index "+m.index+"–"+(m.index+m[0].length)];
  for(var g=1;g<m.length;g++)parts.push("  group "+g+": "+(m[g]===undefined?"(not captured)":"\""+m[g]+"\""));
  if(m.groups)Object.keys(m.groups).forEach(function(k){parts.push("  group <"+k+">: \""+m.groups[k]+"\"");});
  return parts.join("\n");
}
function initRegexLive(){
  function update(){
    var prev=stEl("rxPreview"),cnt=stEl("rxCount");if(!prev)return;
    var pat=stEl("optPattern").value,text=stEl("toolInput").value;
    var flags=rxFlags();if(flags.indexOf("g")<0)flags+="g";
    var re;
    try{re=new RegExp(pat,flags);}catch(e){prev.textContent="Invalid pattern: "+e.message;cnt.textContent="";return;}
    if(!pat){prev.textContent=text;cnt.textContent="";return;}
    var html="",last=0,m,n=0;
    while((m=re.exec(text))!==null&&n<500){
      html+=esc(text.slice(last,m.index))+"<mark>"+esc(m[0])+"</mark>";
      last=m.index+m[0].length;n++;
      if(m[0]==="")re.lastIndex++;
    }
    html+=esc(text.slice(last));
    prev.innerHTML=html||esc(text);
    cnt.textContent=n?n+" match(es) — press Run for the full group-by-group list.":"No matches.";
  }
  ["optPattern","rxFg","rxFi","rxFm","rxFs","rxFu","rxMode"].forEach(function(id){
    var el=stEl(id);if(el){el.addEventListener("input",update);el.addEventListener("change",update);}
  });
  var inp=stEl("toolInput");if(inp)inp.addEventListener("input",update);
  var lib=stEl("rxLib");
  if(lib)lib.addEventListener("change",function(){
    if(RX_LIB[this.value]){stEl("optPattern").value=RX_LIB[this.value];update();}
  });
  setTimeout(update,40);
}

/* ================= COLOR PICKER (visual workbench) =================
   Pick on the saturation/value square and the hue strip (or type any
   format), and every other format follows: HEX, RGB, HSL, HSV, CMYK,
   CSS notations, harmonies and WCAG contrast — all computed locally. */
TOOLS.push(__lt("design/color-picker",{id:"color-picker",cat:"Design",name:"Color Picker",desc:"A visual colour workbench: drag on the saturation/value square and hue strip, or type HEX, RGB or HSL, and every format updates together — HEX, RGB, HSL, HSV, CMYK and ready-to-paste CSS, plus colour harmonies (complementary, analogous, triadic, shades and tints) and WCAG contrast ratios against black and white. Tap any harmony swatch to load it, and copy any format with one tap."},["sample","noInput","hideTextUI","widget","extras"]));

function initColorPicker(){
  var d={h:216.2,s:77.4,v:81.6}; /* HSV master state — exactly #2F6FD0 */
  WIDGET.data.cp=d;
  function clamp(v,a,b){return Math.min(b,Math.max(a,v));}
  function hsvToRgb(h,s,v){
    h=((h%360)+360)%360;s/=100;v/=100;
    var c=v*s,x=c*(1-Math.abs(((h/60)%2)-1)),m=v-c,r=0,g=0,b=0;
    if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}
    else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}
    return [Math.round((r+m)*255),Math.round((g+m)*255),Math.round((b+m)*255)];
  }
  function rgbToHsv(r,g,b){
    r/=255;g/=255;b/=255;var mx=Math.max(r,g,b),mn=Math.min(r,g,b),df=mx-mn,h=0;
    if(df){if(mx===r)h=((g-b)/df)%6;else if(mx===g)h=(b-r)/df+2;else h=(r-g)/df+4;h*=60;if(h<0)h+=360;}
    return [h,mx?df/mx*100:0,mx*100];
  }
  function rgbToHsl(r,g,b){
    r/=255;g/=255;b/=255;var mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,df=mx-mn,h=0,s=0;
    if(df){s=l>0.5?df/(2-mx-mn):df/(mx+mn);if(mx===r)h=((g-b)/df)%6;else if(mx===g)h=(b-r)/df+2;else h=(r-g)/df+4;h*=60;if(h<0)h+=360;}
    return [h,s*100,l*100];
  }
  function hslToHsvRgb(h,s,l){
    s/=100;l/=100;var c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(((h/60)%2)-1)),m=l-c/2,r=0,g=0,b=0;
    if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}
    else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}
    return [Math.round((r+m)*255),Math.round((g+m)*255),Math.round((b+m)*255)];
  }
  function toHex(r,g,b){function p(n){return ("0"+n.toString(16)).slice(-2).toUpperCase();}return "#"+p(r)+p(g)+p(b);}
  function lum(r,g,b){
    function f(c){c/=255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4);}
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);
  }
  function drawSV(){
    var cv=stEl("cpSV"),x=cv.getContext("2d"),W=cv.width,H=cv.height;
    var base=hsvToRgb(d.h,100,100);
    x.fillStyle="rgb("+base[0]+","+base[1]+","+base[2]+")";x.fillRect(0,0,W,H);
    var gw=x.createLinearGradient(0,0,W,0);gw.addColorStop(0,"rgba(255,255,255,1)");gw.addColorStop(1,"rgba(255,255,255,0)");
    x.fillStyle=gw;x.fillRect(0,0,W,H);
    var gb=x.createLinearGradient(0,0,0,H);gb.addColorStop(0,"rgba(0,0,0,0)");gb.addColorStop(1,"rgba(0,0,0,1)");
    x.fillStyle=gb;x.fillRect(0,0,W,H);
    var px=d.s/100*W,py=(1-d.v/100)*H;
    x.beginPath();x.arc(px,py,11,0,7);x.strokeStyle="#fff";x.lineWidth=4;x.stroke();
    x.beginPath();x.arc(px,py,11,0,7);x.strokeStyle="#26190e";x.lineWidth=2;x.stroke();
  }
  function drawHue(){
    var cv=stEl("cpHue"),x=cv.getContext("2d"),W=cv.width,H=cv.height;
    var g=x.createLinearGradient(0,0,0,H);
    for(var i=0;i<=6;i++)g.addColorStop(i/6,"hsl("+(i*60)+",100%,50%)");
    x.fillStyle=g;x.fillRect(0,0,W,H);
    var py=d.h/360*H;
    x.fillStyle="#fff";x.fillRect(0,Math.max(0,py-3),W,6);
    x.fillStyle="#26190e";x.fillRect(0,Math.max(0,py-1),W,2);
  }
  function fmtRow(label,val){
    return '<div class="st-bar" style="margin:4px 0"><span style="min-width:86px;font-weight:700;font-size:.82rem">'+label+'</span><code style="flex:1;overflow-wrap:anywhere">'+esc(val)+'</code><button type="button" class="act2" data-cpcopy="'+esc(val)+'">Copy</button></div>';
  }
  function harmRow(label,hexes){
    return '<div class="st-bar" style="margin:4px 0"><span style="min-width:110px;font-weight:700;font-size:.82rem">'+label+'</span>'
      +hexes.map(function(hx){return '<button type="button" data-cpset="'+hx+'" title="'+hx+'" style="width:38px;height:38px;border:2px solid var(--ink);border-radius:10px;background:'+hx+';cursor:pointer"></button>';}).join("")+"</div>";
  }
  function sync(skip){
    var rgb=hsvToRgb(d.h,d.s,d.v),r=rgb[0],g=rgb[1],b=rgb[2];
    var hsl=rgbToHsl(r,g,b),hex=toHex(r,g,b);
    var k=1-Math.max(r,g,b)/255;
    var cmyk=[0,0,0,0];
    if(k<1)cmyk=[(1-r/255-k)/(1-k),(1-g/255-k)/(1-k),(1-b/255-k)/(1-k),k];
    cmyk=cmyk.map(function(v){return Math.round(v*100);});
    if(skip!=="hex")stEl("cpHex").value=hex;
    if(skip!=="rgb"){stEl("cpR").value=r;stEl("cpG").value=g;stEl("cpB").value=b;}
    if(skip!=="hsl"){stEl("cpH").value=Math.round(hsl[0]);stEl("cpS").value=Math.round(hsl[1]);stEl("cpL").value=Math.round(hsl[2]);}
    stEl("cpNative").value=hex.toLowerCase();
    stEl("cpSwatch").style.background=hex;
    stEl("cpHexBig").textContent=hex;
    stEl("cpFormats").innerHTML=
      fmtRow("HEX",hex)
      +fmtRow("RGB","rgb("+r+", "+g+", "+b+")")
      +fmtRow("HSL","hsl("+Math.round(hsl[0])+", "+Math.round(hsl[1])+"%, "+Math.round(hsl[2])+"%)")
      +fmtRow("HSV","hsv("+Math.round(d.h)+", "+Math.round(d.s)+"%, "+Math.round(d.v)+"%)")
      +fmtRow("CMYK","cmyk("+cmyk[0]+"%, "+cmyk[1]+"%, "+cmyk[2]+"%, "+cmyk[3]+"%)")
      +fmtRow("CSS var","--colour: "+hex+";")
      +fmtRow("Tailwind","bg-["+hex+"]");
    function hxOf(h,s2,v2){var c=hsvToRgb(h,s2,v2);return toHex(c[0],c[1],c[2]);}
    function hxHsl(h,s2,l2){var c=hslToHsvRgb(((h%360)+360)%360,s2,l2);return toHex(c[0],c[1],c[2]);}
    stEl("cpHarmonies").innerHTML=
      harmRow("Complementary",[hex,hxOf(d.h+180,d.s,d.v)])
      +harmRow("Analogous",[hxOf(d.h-30,d.s,d.v),hex,hxOf(d.h+30,d.s,d.v)])
      +harmRow("Triadic",[hex,hxOf(d.h+120,d.s,d.v),hxOf(d.h+240,d.s,d.v)])
      +harmRow("Split",[hex,hxOf(d.h+150,d.s,d.v),hxOf(d.h+210,d.s,d.v)])
      +harmRow("Shades",[hxHsl(hsl[0],hsl[1],Math.max(6,hsl[2]-24)),hxHsl(hsl[0],hsl[1],Math.max(6,hsl[2]-12)),hex])
      +harmRow("Tints",[hex,hxHsl(hsl[0],hsl[1],Math.min(94,hsl[2]+12)),hxHsl(hsl[0],hsl[1],Math.min(94,hsl[2]+24))]);
    var L=lum(r,g,b);
    function ratio(l2){var hi=Math.max(L,l2),lo=Math.min(L,l2);return (hi+0.05)/(lo+0.05);}
    function verdict(v){return v>=7?"AAA":v>=4.5?"AA":v>=3?"AA large text only":"fails AA";}
    var rw=ratio(1),rb=ratio(0);
    stEl("cpContrast").innerHTML="Against <b>white</b>: <b>"+rw.toFixed(2)+" : 1</b> — "+verdict(rw)+". Against <b>black</b>: <b>"+rb.toFixed(2)+" : 1</b> — "+verdict(rb)+".";
    drawSV();drawHue();
    Array.prototype.forEach.call(stEl("cpFormats").querySelectorAll("[data-cpcopy]"),function(btn){
      btn.addEventListener("click",function(){
        var v=btn.getAttribute("data-cpcopy");
        if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(function(){stMsg("cpMsg","Copied: "+v,true);},function(){stMsg("cpMsg","Copy failed — select the text and copy it manually.",false);});
        else stMsg("cpMsg","Clipboard is not available here — select the text and copy it manually.",false);
      });
    });
    Array.prototype.forEach.call(stEl("cpHarmonies").querySelectorAll("[data-cpset]"),function(btn){
      btn.addEventListener("click",function(){setFromHex(btn.getAttribute("data-cpset"));});
    });
  }
  function setFromHex(hex){
    var m=/^#?([0-9a-f]{6})$/i.exec((hex||"").trim());
    if(!m){stMsg("cpMsg","That is not a HEX colour — use the form #2F6FD0.",false);return;}
    var n=parseInt(m[1],16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
    var hsv=rgbToHsv(r,g,b);d.h=hsv[0];d.s=hsv[1];d.v=hsv[2];
    stMsg("cpMsg","",true);sync();
  }
  function dragSV(e){var p=stCanvasPos(e,stEl("cpSV"));d.s=clamp(p.x*100,0,100);d.v=clamp((1-p.y)*100,0,100);sync();}
  function dragHue(e){var p=stCanvasPos(e,stEl("cpHue"));d.h=clamp(p.y*360,0,360);sync();}
  function wireDrag(el,fn){
    var on=false;
    el.addEventListener("pointerdown",function(e){on=true;try{el.setPointerCapture(e.pointerId);}catch(err){}fn(e);});
    el.addEventListener("pointermove",function(e){if(on)fn(e);});
    el.addEventListener("pointerup",function(){on=false;});
    el.addEventListener("pointercancel",function(){on=false;});
  }
  wireDrag(stEl("cpSV"),dragSV);
  wireDrag(stEl("cpHue"),dragHue);
  stEl("cpNative").addEventListener("input",function(){setFromHex(this.value);});
  stEl("cpHex").addEventListener("change",function(){setFromHex(this.value);});
  ["cpR","cpG","cpB"].forEach(function(id){stEl(id).addEventListener("change",function(){
    var r=clamp(parseInt(stEl("cpR").value,10)||0,0,255),g=clamp(parseInt(stEl("cpG").value,10)||0,0,255),b=clamp(parseInt(stEl("cpB").value,10)||0,0,255);
    var hsv=rgbToHsv(r,g,b);d.h=hsv[0];d.s=hsv[1];d.v=hsv[2];sync();
  });});
  ["cpH","cpS","cpL"].forEach(function(id){stEl(id).addEventListener("change",function(){
    var h=clamp(parseFloat(stEl("cpH").value)||0,0,360),s=clamp(parseFloat(stEl("cpS").value)||0,0,100),l=clamp(parseFloat(stEl("cpL").value)||0,0,100);
    var rgb=hslToHsvRgb(h,s,l),hsv=rgbToHsv(rgb[0],rgb[1],rgb[2]);d.h=hsv[0];d.s=hsv[1];d.v=hsv[2];sync();
  });});
  stEl("cpRandom").addEventListener("click",function(){
    d.h=Math.floor(Math.random()*360);d.s=45+Math.floor(Math.random()*55);d.v=45+Math.floor(Math.random()*55);sync();
  });
  sync();
}

/* ================= SQL FORMATTER: query explainer ================= */
function sqlExplainText(sql){
  var s=(sql||"").trim().replace(/'(?:[^']|'')*'/g,"'…'").replace(/--.*$/gm," ").replace(/\/\*[\s\S]*?\*\//g," ");
  if(!s)return "Paste a query in the Input box, then press Explain.";
  var out=["What this query does, clause by clause:",""];
  var cte=/^\s*with\s+/i.test(s);
  if(cte){
    var names=[];var re=/(\w+)\s+as\s*\(/gi,m;
    while((m=re.exec(s))!==null)names.push(m[1]);
    out.push("• WITH — first builds "+names.length+" named temporary result(s) ("+names.join(", ")+") that the main query then reads like tables.");
  }
  function clause(name){
    var mm=new RegExp("\\b"+name+"\\b([\\s\\S]*?)(?=\\b(where|group\\s+by|having|order\\s+by|limit|union|intersect|except|window|qualify)\\b|;|$)","i").exec(s);
    return mm?mm[1].trim().replace(/\s+/g," "):null;
  }
  var from=clause("from");
  if(from)out.push("• FROM — reads from: "+from.split(/\bjoin\b/i)[0].trim()+".");
  var joins=(s.match(/\bjoin\b/gi)||[]).length;
  if(joins)out.push("• JOIN — combines "+joins+" joined table(s): "+(s.match(/\b(?:left|right|inner|full|cross)?\s*join\s+[\w.\"]+/gi)||[]).map(function(j){return j.trim();}).join("; ")+".");
  var where=clause("where");
  if(where)out.push("• WHERE — keeps only rows where: "+where+".");
  var gb=clause("group by");
  if(gb)out.push("• GROUP BY — rolls rows up into one row per: "+gb+".");
  var hv=clause("having");
  if(hv)out.push("• HAVING — after grouping, keeps only groups where: "+hv+".");
  if(/\bover\s*\(/i.test(s))out.push("• Window functions — OVER (...) computes values across a window of rows (ranking, running totals, lead/lag) without collapsing the rows.");
  if(/\bcase\s+when\b/i.test(s))out.push("• CASE WHEN — conditional logic inside the query: different rows get different values based on the WHEN conditions.");
  var sel=/\bselect\b([\s\S]*?)\bfrom\b/i.exec(s);
  if(sel){
    var cols=sel[1].split(",").map(function(c){return c.trim();}).filter(Boolean);
    out.push("• SELECT — returns "+(cols.length>12?"many columns":cols.length+" column(s)")+": "+cols.slice(0,12).join(", ")+(cols.length>12?", …":"")+".");
  }
  var ob=clause("order by");
  if(ob)out.push("• ORDER BY — sorts the result by: "+ob+".");
  var lim=/\blimit\s+(\d+)/i.exec(s);
  if(lim)out.push("• LIMIT — returns at most "+lim[1]+" rows.");
  if(/\bunion\b/i.test(s))out.push("• UNION — stacks the rows of two or more SELECTs into one result.");
  if(/\b(insert\s+into|update\s+\w|delete\s+from|merge\s+into|create\s+(or\s+replace\s+)?(table|view))\b/i.test(s))out.push("• This is a write/DDL statement, not a plain SELECT — it changes data or schema when run.");
  if(out.length<=2)out.push("• A single statement with no WHERE / GROUP BY / JOIN clauses detected — it reads and returns rows largely as they are.");
  out.push("","This is a structural reading of the SQL text — it explains the shape of the query, not the data it will return.");
  return out.join("\n");
}
function initSqlExplain(){
  var extras=stEl("toolExtras");if(!extras||stEl("sfExplainBtn"))return;
  var wrap=document.createElement("div");
  wrap.innerHTML='<div class="st-bar"><button type="button" class="act2" id="sfExplainBtn">Explain this query in plain words</button></div><pre class="console-out" id="sfExplainOut" hidden></pre>';
  extras.appendChild(wrap);
  stEl("sfExplainBtn").addEventListener("click",function(){
    var o=stEl("sfExplainOut");o.hidden=false;o.textContent=sqlExplainText(stEl("toolInput").value);
  });
}

/* ================= BATCH 46 — REAL PER-LANGUAGE FORMATTER ENGINES (P0 item 2) =================
   The P0 plan's formatter wave, done with the real engines — never a
   regex tidy-up dressed as a formatter:
   · Python — Ruff 0.17.6 (MIT, Astral) compiled to WebAssembly. Its
     wasm-bindgen glue ships as an ES module, which this page cannot use
     (all hub scripts are classic), so the glue was converted to a
     classic script at build time and ships in assets/ruff-wasm-classic.js;
     the unmodified 10 MB engine binary is fetched from jsDelivr on the
     first Run, then formats locally in this tab.
   · Go — gofmt and Bash — shfmt (mvdan/sh), via the @wasm-fmt WASM
     builds (MIT). Their wasm ABI is a six-function surface
     (alloc/format/output_ptr/output_len/dispose, plus set_options /
     set_path for shfmt), driven by the small hand-written loader below.
   · SQL — the sql-formatter library 12.2.0 (MIT), 16 dialects, loaded
     from jsDelivr as a classic UMD script (window.sqlFormatter).
   · PHP — Prettier 2.8.8 + @prettier/plugin-php 0.19.7 (MIT), classic
     standalone builds from jsDelivr.
   · Java + C# — clang-format 23.1.6 (Apache-2.0 with LLVM exception)
     via the @wasm-fmt WASM build; its Emscripten glue was converted to
     a classic script the same way ((externalised to assets/vendor/engines/)).
     Honest scope: clang-format is a real formatter for both languages,
     but it is not google-java-format and not CSharpier — the style
     presets are clang-format's own.
   Every engine downloads once, on the first Run only (autoRunSample
   holds these tools at "sample loaded — press Run"), and a failed
   download says so plainly instead of falling back to a fake result. */
var FMTENG={cache:{}};
function fmtLoadScript(key,src,integrity){
  if(FMTENG.cache[key])return FMTENG.cache[key];
  var p=new Promise(function(res,rej){
    var s=document.createElement("script");
    s.src=src;
    if(integrity){s.integrity=integrity;s.crossOrigin="anonymous";}
    s.onload=function(){res(true);};
    s.onerror=function(){rej(new Error("An engine script could not be downloaded ("+src+") — check your connection and try again."));};
    document.head.appendChild(s);
  });
  p.catch(function(){delete FMTENG.cache[key];});
  FMTENG.cache[key]=p;
  return p;
}
function fmtFetchWasm(key,url,label){
  if(FMTENG.cache[key])return FMTENG.cache[key];
  var p=fetch(url).then(function(r){
    if(!r.ok)throw new Error("Download failed (HTTP "+r.status+")");
    return r.arrayBuffer();
  }).catch(function(e){
    delete FMTENG.cache[key];
    throw new Error("The "+label+" could not be downloaded — check your connection and try again. ("+(e&&e.message?e.message:e)+")");
  });
  FMTENG.cache[key]=p;
  return p;
}
function fmtFetchB64Wasm(key,url,label){
  if(FMTENG.cache[key])return FMTENG.cache[key];
  var p=fetch(url).then(function(r){
    if(!r.ok)throw new Error("Download failed (HTTP "+r.status+")");
    return r.text();
  }).then(function(t){
    var bin=atob(t.replace(/\s+/g,"")),bytes=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    return bytes.buffer;
  }).catch(function(e){
    delete FMTENG.cache[key];
    throw new Error("The "+label+" could not be downloaded — check your connection and try again. ("+(e&&e.message?e.message:e)+")");
  });
  FMTENG.cache[key]=p;
  return p;
}
function fmtRuff(){
  if(FMTENG.cache["eng:ruff"])return FMTENG.cache["eng:ruff"];
  var p=fmtLoadScript("js:ruffGlue","/assets/vendor/engines/ruff-glue.js"+(window.__SPV?"?v="+window.__SPV:"")).then(function(){
    if(!window.RuffWasm)throw new Error("The Ruff engine script loaded but did not initialise — reload the page and try again.");
    return fmtFetchWasm("bin:ruff","https://cdn.jsdelivr.net/npm/@astral-sh/ruff-wasm-web@0.17.6/ruff_wasm_bg.wasm","Ruff engine (~10 MB)");
  }).then(function(bytes){
    return WebAssembly.compile(bytes);
  }).then(function(compiled){
    return Promise.resolve(window.RuffWasm.init({module_or_path:compiled})).then(function(){return window.RuffWasm;});
  }).catch(function(e){delete FMTENG.cache["eng:ruff"];throw e;});
  FMTENG.cache["eng:ruff"]=p;
  return p;
}
function fmtSimpleWasm(key,url,label){
  if(FMTENG.cache[key])return FMTENG.cache[key];
  var p=fmtFetchWasm(key+":bin",url,label).then(function(bytes){
    var mod=new WebAssembly.Module(bytes);
    var inst=new WebAssembly.Instance(mod,{});
    var wasm=inst.exports;
    if(wasm._initialize)wasm._initialize();
    var enc=new TextEncoder(),dec=new TextDecoder();
    return {
      wasm:wasm,
      writeStr:function(s){var b=enc.encode(s);var ptr=wasm.alloc(b.length);new Uint8Array(wasm.memory.buffer,ptr,b.length).set(b);},
      readOut:function(){var ptr=wasm.output_ptr(),len=wasm.output_len();return dec.decode(new Uint8Array(wasm.memory.buffer,ptr,len));}
    };
  }).catch(function(e){delete FMTENG.cache[key];throw e;});
  FMTENG.cache[key]=p;
  return p;
}
function fmtGoRun(src){
  return fmtSimpleWasm("eng:gofmt","https://cdn.jsdelivr.net/npm/@wasm-fmt/gofmt@0.7.3/gofmt.wasm","gofmt engine (~270 KB)").then(function(h){
    try{
      h.writeStr(src);
      var r=h.wasm.format(),out=h.readOut();
      if(r===1)return out;
      if(r===0)return src;
      throw new Error("gofmt: "+(out||"could not parse this file."));
    }finally{h.wasm.dispose();}
  });
}
function fmtShRun(src,opts){
  return fmtSimpleWasm("eng:shfmt","https://cdn.jsdelivr.net/npm/@wasm-fmt/shfmt@0.2.7/shfmt.wasm","shfmt engine (~400 KB)").then(function(h){
    try{
      if(opts){h.writeStr(JSON.stringify(opts));h.wasm.set_options();}
      h.writeStr(src);
      var r=h.wasm.format(),out=h.readOut();
      if(r===1)return out;
      if(r===0)return src;
      throw new Error("shfmt: "+(out||"could not parse this script."));
    }finally{h.wasm.dispose();}
  });
}
function fmtSqlLib(){
  if(window.sqlFormatter)return Promise.resolve(window.sqlFormatter);
  return fmtLoadScript("js:sqlfmt","https://cdn.jsdelivr.net/npm/sql-formatter@12.2.0/dist/sql-formatter.min.js","sha384-epez59MI+VubriHfNxEen+GGN3L0gZbXiB3CrKZ6lu2xZFOBCyH1wUW/XfEujV/V").then(function(){
    if(!window.sqlFormatter)throw new Error("The sql-formatter library loaded but did not initialise — reload the page and try again.");
    return window.sqlFormatter;
  });
}
function fmtPhpLib(){
  if(window.prettier&&window.prettierPlugins&&window.prettierPlugins.php)return Promise.resolve(true);
  return fmtLoadScript("js:prettier","https://cdn.jsdelivr.net/npm/prettier@2.8.8/standalone.js","sha384-xuwen8ua1yr4o8ZsT+ncOCrFdAHIG96JnkQA7kZHp9ScRz2jPLQsoyahrvqyB2Ca").then(function(){
    return fmtLoadScript("js:phpPlugin","https://cdn.jsdelivr.net/npm/@prettier/plugin-php@0.19.7/standalone.js","sha384-lyiPxsjTem31pZ974z/b5Mj1O1jXjaKsb2HQEe3FvM7ekoIhi6q8h5jyfAoLpRAb");
  }).then(function(){
    if(!(window.prettier&&window.prettierPlugins&&window.prettierPlugins.php))throw new Error("The Prettier PHP engine loaded but did not initialise — reload the page and try again.");
    return true;
  });
}
function fmtClang(){
  if(FMTENG.cache["eng:clang"])return FMTENG.cache["eng:clang"];
  var p=fmtLoadScript("js:clangGlue","/assets/vendor/engines/clang-glue.js"+(window.__SPV?"?v="+window.__SPV:"")).then(function(){
    if(!window.ClangFormatModule)throw new Error("The clang-format engine script loaded but did not initialise — reload the page and try again.");
    return fmtFetchWasm("bin:clang","https://cdn.jsdelivr.net/npm/@wasm-fmt/clang-format@23.1.6/clang-format.wasm","clang-format engine (~2.6 MB)");
  }).then(function(bytes){
    return WebAssembly.compile(bytes);
  }).then(function(compiled){
    var mod=window.ClangFormatModule.createModule({wasm:compiled});
    return new Promise(function(res,rej){
      var tries=0;
      (function poll(){
        if(mod.ClangFormat){res(mod);return;}
        if(++tries>240){rej(new Error("The clang-format engine did not start — reload the page and try again."));return;}
        setTimeout(poll,25);
      })();
    });
  }).catch(function(e){delete FMTENG.cache["eng:clang"];throw e;});
  FMTENG.cache["eng:clang"]=p;
  return p;
}
function fmtClangRun(src,filename,style){
  return fmtClang().then(function(mod){
    var f=new mod.ClangFormat();
    try{
      f.with_style(style);
      var r=f.format(src,filename);
      if(r.status===mod.ResultStatus.Error)throw new Error("clang-format: "+(r.content||"could not format this code."));
      if(r.status===mod.ResultStatus.Unchanged)return src;
      return r.content;
    }finally{if(f.delete)f.delete();}
  });
}
TOOLS.push(
__lt("developer/python-format",{id:"python-format",cat:"Developer",name:"Python Formatter & Linter (Ruff)",desc:"The real Ruff formatter and linter — Ruff 0.17.6 (MIT, by Astral) compiled to WebAssembly — not a whitespace tidy-up: it re-wraps long lines, normalises quotes, sorts out spacing and blank lines exactly like the Ruff on your machine, and its Check mode runs Ruff's linter over your code too. The first Run downloads the engine (~10 MB) from the jsDelivr CDN; after that it runs entirely in this tab and your code never leaves the device. For a no-download tidy of tabs and trailing spaces, the basic Python Formatter below stays instant."},["sample","engineDl","extras","run"]),
__lt("developer/go-format",{id:"go-format",cat:"Developer",name:"Go Formatter (gofmt)",desc:"The real gofmt — Go's own formatter compiled to WebAssembly (the @wasm-fmt build of Go's format package, MIT) — so the output is byte-for-byte what gofmt on your machine produces, tabs and all. gofmt has no style options by design: one canonical format. Parse errors come back with gofmt's own line and column. The first Run downloads the engine (~270 KB) from the jsDelivr CDN; after that it runs entirely in this tab."},["sample","engineDl","run"]),
__lt("developer/bash-format",{id:"bash-format",cat:"Developer",name:"Bash & Shell Formatter (shfmt)",desc:"The real shfmt — mvdan/sh compiled to WebAssembly (@wasm-fmt build, MIT) — the same parser and printer as the shfmt command: it re-indents if/for/while/case blocks, normalises spacing and can simplify or minify, and it reports genuine shell parse errors with positions. Options mirror shfmt's own flags. The first Run downloads the engine (~400 KB) from the jsDelivr CDN; after that it runs entirely in this tab."},["sample","engineDl","extras","run"]),
__lt("sql-and-databases/sql-format-lib",{id:"sql-format-lib",cat:"SQL & Databases",name:"SQL Formatter — sql-formatter Library (16 Dialects)",desc:"The widely-used sql-formatter JavaScript library itself (v12.2.0, MIT), loaded from the jsDelivr CDN on first Run — a second, independent SQL formatter alongside the hub's in-house one, with the dialect breadth the library is known for: Standard SQL, BigQuery, PostgreSQL, MySQL, MariaDB, Snowflake, Trino, Spark, Hive, SQLite, PL/SQL (Oracle), Transact-SQL, Db2, Redshift, N1QL (Couchbase) and SingleStoreDB. Keyword casing, indent width and standard/tabular indent styles are the library's own options. Parse errors are the library's own messages."},["sample","engineDl","extras","run"]),
__lt("developer/php-format",{id:"php-format",cat:"Developer",name:"PHP Formatter (Prettier)",desc:"Real PHP formatting with Prettier and its official PHP plugin (@prettier/plugin-php 0.19.7, MIT) — the same engine editors run: it re-flows arrays, aligns method chains, normalises quotes and brace style (PSR-2 or 1TBS), and reports parse errors with the line, column and the offending line. The first Run downloads Prettier and the plugin (~630 KB together) from the jsDelivr CDN; after that it runs entirely in this tab."},["sample","engineDl","extras","run"]),
__lt("developer/java-format",{id:"java-format",cat:"Developer",name:"Java Formatter (clang-format)",desc:"Real Java formatting with clang-format 23.1.6 — the LLVM formatter compiled to WebAssembly (@wasm-fmt build; clang-format is Apache-2.0 with the LLVM exception) — with its Google, LLVM, Chromium, Mozilla and WebKit style presets and your choice of indent width. Honest scope: clang-format is a genuine Java formatter, but it is not google-java-format — if your project pins google-java-format's exact output, treat this as a close, fast approximation. The first Run downloads the engine (~2.6 MB) from the jsDelivr CDN; after that it runs entirely in this tab."},["sample","engineDl","extras","run"]),
__lt("developer/csharp-format",{id:"csharp-format",cat:"Developer",name:"C# Formatter (clang-format)",desc:"Real C# formatting with clang-format 23.1.6 — the LLVM formatter compiled to WebAssembly (@wasm-fmt build; clang-format is Apache-2.0 with the LLVM exception) — with the Microsoft style preset (Allman braces, the Visual Studio look) or LLVM/Google bases, and your choice of indent width. Honest scope: clang-format genuinely parses and formats C#, but it is not CSharpier — a project pinned to CSharpier's exact output should treat this as a close approximation. The first Run downloads the engine (~2.6 MB, shared with the Java Formatter) from the jsDelivr CDN; after that it runs entirely in this tab."},["sample","engineDl","extras","run"])
);


/* ================= BATCH 47 — P1: FORMATTER WAVE 2 (real engines) =================
   C/C++ joins Java and C# on the clang-format engine that is already
   here. Rust, Kotlin and Swift use the @scalar WASM builds of the real
   formatters (rustfmt, ktfmt, swift-format — Apache-2.0 / MIT engine
   licences), verified in Node against these exact loaders before they
   were wired in:
   · Kotlin — the ktfmt module imports nothing and speaks a small alloc/
     format/result ABI; its 882 KB binary ships in assets/ktfmt.wasm.
   · Rust + Swift — WASI reactors that read input/config files from a
     preopened in-memory directory and write an output file, driven by
     the @bjorn3/browser_wasi_shim build in assets/wasi-shim-classic.js.
     Their binaries travel brotli-compressed on jsDelivr (rustfmt
     1.36 MB → 6.5 MB; swift-format 13.1 MB → 51.8 MB) and are expanded
     in-tab by the brotli-dec-wasm decoder in (externalised to assets/vendor/engines/)
     (or the browser's own DecompressionStream where it has brotli).
   Ruby is the one wave-2 language NOT shipped: the real formatters
   (Syntax Tree, RuboCop) need a CRuby runtime and a gem set that no
   verified classic-script WASM build provides, and a regex tidy-up
   dressed as a formatter is exactly what this hub refuses to ship. */
function fmtWasiShim(){
  if(window.WasiShim)return Promise.resolve(window.WasiShim);
  return fmtLoadScript("js:wasiShim","/assets/vendor/engines/wasi-shim.js"+(window.__SPV?"?v="+window.__SPV:"")).then(function(){
    if(!window.WasiShim)throw new Error("The WASI shim script loaded but did not initialise — reload the page and try again.");
    return window.WasiShim;
  });
}
function fmtBrotliBytes(brUrl,label){
  var nativeOk=false;
  try{nativeOk=typeof DecompressionStream!=="undefined"&&(function(){new DecompressionStream("brotli");return true;})();}catch(e){nativeOk=false;}
  return fmtFetchWasm("br:"+brUrl,brUrl,label).then(function(buf){
    var bytes=new Uint8Array(buf);
    if(nativeOk){
      var ds=new DecompressionStream("brotli");
      var stream=new Blob([bytes]).stream().pipeThrough(ds);
      return new Response(stream).arrayBuffer();
    }
    return fmtLoadScript("js:brotliDec","/assets/vendor/engines/brotli-dec.js"+(window.__SPV?"?v="+window.__SPV:"")).then(function(){
      if(!window.BrotliDec)throw new Error("The brotli decoder script loaded but did not initialise — reload the page and try again.");
      return fmtFetchWasm("bin:brotliDec","https://cdn.jsdelivr.net/npm/brotli-dec-wasm@2.3.2/pkg/brotli_dec_wasm_bg.wasm","brotli decoder (~210 KB)");
    }).then(function(decBytes){
      window.BrotliDec.initSync({module:decBytes});
      return window.BrotliDec.decompress(bytes).buffer;
    });
  });
}
function fmtScalarWasi(key,brUrl,label,cwdName){
  if(FMTENG.cache["eng:"+key])return FMTENG.cache["eng:"+key];
  var p=Promise.all([fmtWasiShim(),fmtBrotliBytes(brUrl,label)]).then(function(pair){
    var S=pair[0];
    return WebAssembly.compile(pair[1]).then(function(mod){
      var workFiles=new Map(),diagnostics=[];
      var wasi=new S.WASI([cwdName],[],[
        new S.OpenFile(new S.File([])),
        S.ConsoleStdout.lineBuffered(function(){}),
        S.ConsoleStdout.lineBuffered(function(line){diagnostics.push(line);}),
        new S.PreopenDirectory("/work",workFiles)
      ],{debug:false});
      return WebAssembly.instantiate(mod,{wasi_snapshot_preview1:wasi.wasiImport}).then(function(inst){
        wasi.initialize(inst);
        return {S:S,run:inst.exports.run,workFiles:workFiles,diagnostics:diagnostics};
      });
    });
  }).catch(function(e){delete FMTENG.cache["eng:"+key];throw e;});
  FMTENG.cache["eng:"+key]=p;
  return p;
}
function fmtRustConfigText(config){
  /* rustfmt's WASI build reads its config file as plain `key = value` text
     lines. A config OBJECT written straight into that file stringifies to
     "[object Object]", which rustfmt rejects with "malformed config line,
     expected key=value: [object Object]" — so every config goes through
     this serializer first: one `key = value` per line, values written bare
     (this engine's parser is a plain key=value reader, not full TOML — it
     rejects a quoted edition value). A string config is already text and
     passes through untouched. */
  if(config==null)return "";
  if(typeof config==="string")return config;
  var lines=[];
  Object.keys(config).forEach(function(k){
    var v=config[k];
    if(v===undefined||v===null)return;
    var val;
    if(typeof v==="boolean")val=v?"true":"false";
    else val=String(v);
    lines.push(k+" = "+val);
  });
  return lines.length?lines.join("\n")+"\n":"";
}
function fmtRustRun(src,config){
  return fmtScalarWasi("rustfmt","https://cdn.jsdelivr.net/npm/@scalar/rust-fmt@0.5.0/rust_fmt.wasm.br","rustfmt engine (~1.4 MB download, ~6.5 MB expanded)","rust_fmt").then(function(h){
    var enc=new TextEncoder(),dec=new TextDecoder();
    h.workFiles.set("input.rs",new h.S.File(enc.encode(String(src))));
    h.workFiles.set("config",new h.S.File(enc.encode(fmtRustConfigText(config))));
    h.workFiles.delete("output.rs");h.diagnostics.length=0;
    var status;
    try{status=h.run();}
    catch(e){delete FMTENG.cache["eng:rustfmt"];throw new Error("rustfmt crashed on this source — usually nesting deep enough to exhaust its stack. ("+(e&&e.message?e.message:e)+")");}
    if(status!==0){
      var detail=h.diagnostics.join("\n").replace(/^rust_fmt: /gm,"");
      throw new Error("rustfmt: "+(detail||("failed with status "+status)));
    }
    var out=h.workFiles.get("output.rs");
    if(!out)throw new Error("rustfmt reported success but produced no output.");
    return dec.decode(out.data);
  });
}
function fmtSwiftRun(src,configObj){
  return fmtScalarWasi("swiftfmt","https://cdn.jsdelivr.net/npm/@scalar/swift-fmt@0.3.1/swift_fmt.wasm.br","swift-format engine (~13 MB download, ~52 MB expanded)","swift_fmt").then(function(h){
    var enc=new TextEncoder(),dec=new TextDecoder();
    h.workFiles.set("input.swift",new h.S.File(enc.encode(String(src))));
    h.workFiles.set("config.json",new h.S.File(enc.encode(JSON.stringify(configObj||{}))));
    h.workFiles.delete("output.swift");h.diagnostics.length=0;
    var status;
    try{status=h.run();}
    catch(e){delete FMTENG.cache["eng:swiftfmt"];throw new Error("swift-format crashed on this source — usually nesting deep enough to exhaust its stack. ("+(e&&e.message?e.message:e)+")");}
    if(status!==0)throw new Error("swift-format: "+(h.diagnostics.join("\n")||("failed with status "+status)));
    var out=h.workFiles.get("output.swift");
    if(!out)throw new Error("swift-format reported success but produced no output.");
    return dec.decode(out.data);
  });
}
function fmtKotlinRun(src,o){
  var key="eng:ktfmt";
  var p=FMTENG.cache[key];
  if(!p){
    p=fmtFetchB64Wasm("bin:ktfmt","/assets/vendor/engines/ktfmt.wasm.b64.txt"+(window.__SPV?"?v="+window.__SPV:""),"ktfmt engine (~880 KB)").then(function(bytes){
      return WebAssembly.compile(bytes);
    }).catch(function(e){delete FMTENG.cache[key];throw e;});
    FMTENG.cache[key]=p;
  }
  return p.then(function(mod){
    var inst=new WebAssembly.Instance(mod,{}),ex=inst.exports;
    var cap=Math.max(1024,src.length*3);
    var ptr=ex.kotlin_fmt_alloc(cap);
    var written=new TextEncoder().encodeInto(src,new Uint8Array(ex.memory.buffer,ptr,cap)).written;
    var status=ex.kotlin_fmt_format(ptr,cap,written,o.style,o.maxWidth,o.blockIndent,o.continuationIndent,o.trailingCommas,o.removeUnusedImports,o.preserveLambdaBreaks);
    var out=new TextDecoder().decode(new Uint8Array(ex.memory.buffer,ex.kotlin_fmt_result_ptr(),ex.kotlin_fmt_result_len()));
    if(status!==0)throw new Error("ktfmt: "+(out||"could not format this code."));
    return out;
  });
}
TOOLS.push(
__lt("developer/cpp-format",{id:"cpp-format",cat:"Developer",name:"C / C++ Formatter (clang-format)",desc:"Real C and C++ formatting with clang-format 23.1.6 — the LLVM formatter compiled to WebAssembly (@wasm-fmt build; clang-format is Apache-2.0 with the LLVM exception) — the same engine the Java and C# formatters here already run, pointed at C/C++ with its LLVM, Google, Chromium, Mozilla and WebKit presets, your indent width, and a column limit you can set or switch off. The first Run downloads the engine (~2.6 MB, shared with the Java and C# formatters) from the jsDelivr CDN; after that it runs entirely in this tab."},["sample","engineDl","extras","run"]),
__lt("developer/rust-format",{id:"rust-format",cat:"Developer",name:"Rust Formatter (rustfmt)",desc:"The real rustfmt — Rust's own formatter compiled to WebAssembly (the @scalar/rust-fmt build of rustfmt; rustfmt is Apache-2.0 / MIT) — so the output is what `cargo fmt` would produce, not an approximation: it re-flows chains, normalises generics spacing and applies your max_width and edition exactly like a rustfmt.toml. The first Run downloads the compressed engine (~1.4 MB from the jsDelivr CDN, ~6.5 MB expanded in-tab); after that it runs entirely in this tab and your code never leaves the device."},["sample","engineDl","extras","run"]),
__lt("developer/kotlin-format",{id:"kotlin-format",cat:"Developer",name:"Kotlin Formatter (ktfmt)",desc:"Real Kotlin formatting with ktfmt — Meta's Kotlin formatter, compiled to WebAssembly (the @scalar/kotlin-fmt build; ktfmt is Apache-2.0) — in its three house styles: Meta (the ktfmt default, 100-column, 4-space continuation), Google (the android kotlin style) and Kotlinlang (the kotlinlang.org style), with trailing-comma management and unused-import removal as real ktfmt options. The engine (~880 KB) ships inside the hub and loads on the first Run; after that it runs entirely in this tab."},["sample","engineDl","extras","run"]),
__lt("developer/swift-format",{id:"swift-format",cat:"Developer",name:"Swift Formatter (swift-format)",desc:"The real swift-format — Apple's Swift formatter compiled to WebAssembly (the @scalar/swift-fmt build; swift-format is Apache-2.0) — with its own Configuration: line length, space indentation and switch-case label indentation behave exactly as a .swift-format file drives them. Be aware before the first Run: this engine is the full Swift toolchain runtime — a ~13 MB download from the jsDelivr CDN that expands to ~52 MB in memory — so it is happiest on a desktop browser; on a phone it can be slow or the browser may refuse it. After the download it runs entirely in this tab."},["sample","engineDl","extras","run"])
);


/* ================= BATCH 47 — P1: SHARED SCHEMA PARSER =================
   One tolerant parser for the three schema notations the P1 tools take:
   SQL CREATE TABLE DDL, DBML and Prisma. Output model:
   {tables:[{name, cols:[{name,type,pk,notNull,unique,def,fk:{table,col}}]}],
    refs:[{ft,fc,tt,tc}]} — fk also mirrored into refs. Written in-house;
   the DBML handling follows the DBML spec's public syntax (the same
   notation @dbml/core, Apache-2.0, implements) — no code lifted. */
function p1SplitTop(s,sep){
  var out=[],depth=0,cur="",q=null;
  for(var i=0;i<s.length;i++){
    var c=s.charAt(i);
    if(q){cur+=c;if(c===q)q=null;continue;}
    if(c==="'"||c==='"'||c==="`"){q=c;cur+=c;continue;}
    if(c==="("||c==="[")depth++;
    if(c===")"||c==="]")depth--;
    if(c===sep&&depth===0){out.push(cur);cur="";continue;}
    cur+=c;
  }
  if(cur.trim()!=="")out.push(cur);
  return out;
}
function p1Balanced(s,openIdx,open,close){
  var depth=0,q=null;
  for(var i=openIdx;i<s.length;i++){
    var c=s.charAt(i);
    if(q){if(c===q)q=null;continue;}
    if(c==="'"||c==='"')q=c;
    else if(c===open)depth++;
    else if(c===close){depth--;if(depth===0)return {body:s.slice(openIdx+1,i),end:i};}
  }
  return {body:s.slice(openIdx+1),end:s.length};
}
function p1CleanName(n){return String(n||"").replace(/["`\[\]]/g,"").split(".").pop();}
function p1ParseSQLSchema(text){
  var tables=[],refs=[];
  var clean=text.replace(/\/\*[\s\S]*?\*\//g," ").replace(/^\s*--.*$/gm," ");
  var re=/create\s+(?:or\s+replace\s+)?table\s+(?:if\s+not\s+exists\s+)?((?:"[^"]+"|[\w.]+|`[^`]+`)+)\s*\(/gi,m;
  while((m=re.exec(clean))!==null){
    var tname=p1CleanName(m[1]);
    var bal=p1Balanced(clean,re.lastIndex-1,"(",")");
    var t={name:tname,cols:[]};
    var byName={};
    function addCol(c){t.cols.push(c);byName[c.name.toLowerCase()]=c;}
    p1SplitTop(bal.body,",").forEach(function(part){
      var p=part.trim();if(!p)return;
      var pkM=/^primary\s+key\s*\(([^)]*)\)/i.exec(p);
      if(pkM){pkM[1].split(",").forEach(function(cn){var c=byName[p1CleanName(cn.trim()).toLowerCase()];if(c)c.pk=true;});return;}
      var fkM=/^(?:constraint\s+\S+\s+)?foreign\s+key\s*\(([^)]*)\)\s*references\s+((?:"[^"]+"|[\w.]+)+)\s*\(([^)]*)\)/i.exec(p);
      if(fkM){var fc=p1CleanName(fkM[1].split(",")[0].trim()),tc=p1CleanName(fkM[3].split(",")[0].trim()),tt=p1CleanName(fkM[2]);
        var col=byName[fc.toLowerCase()];if(col)col.fk={table:tt,col:tc};refs.push({ft:tname,fc:fc,tt:tt,tc:tc});return;}
      if(/^(unique|check|key|index|constraint)\b/i.test(p))return;
      var cm=/^((?:"[^"]+")|(?:`[^`]+`)|[\w]+)\s+([\s\S]+)$/.exec(p);
      if(!cm)return;
      var col={name:p1CleanName(cm[1]),type:"",pk:false,notNull:false,unique:false,def:null,fk:null};
      var rest=cm[2].trim();
      var words=rest.split(/\s+/),typeWords=[],i=0;
      var stopWords={primary:1,not:1,null:1,unique:1,default:1,references:1,check:1,generated:1,auto_increment:1,autoincrement:1,collate:1,comment:1,constraint:1};
      while(i<words.length){
        var w=words[i],wl=w.toLowerCase().replace(/[^a-z_]/g,"");
        if(typeWords.length&&stopWords[wl])break;
        typeWords.push(w);i++;
        if(/\)$/.test(w))break;
        if(typeWords.length>=4)break;
      }
      col.type=typeWords.join(" ").replace(/\s+\)/g,")");
      var tail=words.slice(i).join(" ");
      if(/\bprimary\s+key\b/i.test(tail)||/\bprimary\s+key\b/i.test(rest))col.pk=true;
      if(/\bnot\s+null\b/i.test(rest))col.notNull=true;
      if(/\bunique\b/i.test(tail))col.unique=true;
      var dm=/\bdefault\s+(\([^)]*\)|'[^']*'|[\w.+-]+)/i.exec(rest);if(dm)col.def=dm[1];
      var rm=/\breferences\s+((?:"[^"]+"|[\w.]+)+)\s*\(([^)]*)\)/i.exec(rest);
      if(rm){col.fk={table:p1CleanName(rm[1]),col:p1CleanName(rm[2].split(",")[0].trim())};refs.push({ft:tname,fc:col.name,tt:col.fk.table,tc:col.fk.col});}
      addCol(col);
    });
    tables.push(t);
  }
  return {tables:tables,refs:refs};
}
function p1ParseDBMLSchema(text){
  var tables=[],refs=[];
  var clean=text.replace(/\/\/.*$/gm," ");
  var re=/Table\s+"?([\w.]+)"?(?:\s+as\s+\w+)?\s*\{/g,m;
  while((m=re.exec(clean))!==null){
    var t={name:m[1],cols:[]};
    var bal=p1Balanced(clean,re.lastIndex-1,"{","}");
    bal.body.split("\n").forEach(function(line){
      var L=line.trim();if(!L||/\{$/.test(L)||/^\}/.test(L))return;
      var cm=/^"?([\w]+)"?\s+([\w.(), ]+?)(?:\s*\[([^\]]*)\])?\s*$/.exec(L);
      if(!cm)return;
      var col={name:cm[1],type:cm[2].trim(),pk:false,notNull:false,unique:false,def:null,fk:null};
      var attrs=cm[3]||"";
      if(/\bpk\b|primary\s+key/i.test(attrs))col.pk=true;
      if(/not\s+null/i.test(attrs))col.notNull=true;
      if(/\bunique\b/i.test(attrs))col.unique=true;
      var dm=/default:\s*('[^']*'|[\w.+-]+)/i.exec(attrs);if(dm)col.def=dm[1];
      var rm=/ref:\s*(>|<)\s*([\w.]+)\.([\w]+)/i.exec(attrs);
      if(rm){if(rm[1]===">"){col.fk={table:rm[2],col:rm[3]};refs.push({ft:t.name,fc:col.name,tt:rm[2],tc:rm[3]});}else{refs.push({ft:rm[2],fc:rm[3],tt:t.name,tc:col.name});}}
      t.cols.push(col);
    });
    tables.push(t);
  }
  var rr=/Ref:\s*([\w.]+)\.([\w]+)\s*(>|<|-)\s*([\w.]+)\.([\w]+)/g;
  while((m=rr.exec(clean))!==null){
    if(m[3]===">")refs.push({ft:m[1],fc:m[2],tt:m[4],tc:m[5]});
    else if(m[3]==="<")refs.push({ft:m[4],fc:m[5],tt:m[1],tc:m[2]});
  }
  refs.forEach(function(r){tables.forEach(function(t){if(t.name===r.ft)t.cols.forEach(function(c){if(c.name===r.fc&&!c.fk)c.fk={table:r.tt,col:r.tc};});});});
  return {tables:tables,refs:refs};
}
function p1ParsePrismaSchema(text){
  var tables=[],refs=[];
  var re=/model\s+(\w+)\s*\{/g,m;
  while((m=re.exec(text))!==null){
    var t={name:m[1],cols:[]};
    var bal=p1Balanced(text,re.lastIndex-1,"{","}");
    var pendingFk=[];
    bal.body.split("\n").forEach(function(line){
      var L=line.trim();if(!L)return;
      var idM=/^@@id\s*\(\s*\[([^\]]*)\]/.exec(L);
      if(idM){idM[1].split(",").forEach(function(cn){var nm=cn.trim().replace(/"/g,"");t.cols.forEach(function(c){if(c.name===nm)c.pk=true;});});return;}
      if(/^@@/.test(L))return;
      var cm=/^(\w+)\s+([A-Za-z]\w*)(\[\]|\?)?\s*(.*)$/.exec(L);
      if(!cm)return;
      var fname=cm[1],ftype=cm[2],suffix=cm[3]||"",attrs=cm[4]||"";
      var relM=/@relation\s*\(([^)]*)\)/.exec(attrs);
      if(relM&&!/fields\s*:/.test(relM[1])===false){
        var fM=/fields\s*:\s*\[(\w+)\]/.exec(relM[1]),rM=/references\s*:\s*\[(\w+)\]/.exec(relM[1]);
        if(fM&&rM){pendingFk.push({col:fM[1],tt:ftype,tc:rM[1]});return;}
      }
      if(relM&&!/fields\s*:/.test(relM[1]))return; /* opposite side of a relation — not a column */
      var col={name:fname,type:ftype+(suffix==="[]"?"[]":""),pk:/@id\b/.test(attrs),notNull:suffix!=="?",unique:/@unique\b/.test(attrs),def:null,fk:null};
      var dm=/@default\s*\(([^)]*)\)/.exec(attrs);if(dm)col.def=dm[1];
      t.cols.push(col);
    });
    pendingFk.forEach(function(fk){
      var found=null;t.cols.forEach(function(c){if(c.name===fk.col)found=c;});
      if(!found){found={name:fk.col,type:"Int",pk:false,notNull:true,unique:false,def:null,fk:null};t.cols.push(found);}
      found.fk={table:fk.tt,col:fk.tc};refs.push({ft:t.name,fc:fk.col,tt:fk.tt,tc:fk.tc});
    });
    tables.push(t);
  }
  return {tables:tables,refs:refs};
}
function p1ParseSchemaText(text,format){
  var f=format||"auto";
  if(f==="auto"){
    if(/create\s+(?:or\s+replace\s+)?table/i.test(text))f="sql";
    else if(/^\s*model\s+\w+\s*\{/m.test(text))f="prisma";
    else if(/\bTable\s+"?[\w.]+"?\s*\{/.test(text)||/\bRef:/.test(text))f="dbml";
    else f="sql";
  }
  var model=f==="dbml"?p1ParseDBMLSchema(text):f==="prisma"?p1ParsePrismaSchema(text):p1ParseSQLSchema(text);
  if(!model.tables.length)throw new Error("No tables found — check the format: SQL needs CREATE TABLE statements, DBML needs Table blocks, Prisma needs model blocks.");
  return model;
}
function p1TopoOrder(model){
  var names=model.tables.map(function(t){return t.name;});
  var deps={};names.forEach(function(n){deps[n]={};});
  model.refs.forEach(function(r){if(deps[r.ft]&&r.tt!==r.ft&&deps[r.tt]!==undefined)deps[r.ft][r.tt]=1;});
  var done=[],remaining=names.slice(),guard=0;
  while(remaining.length&&guard++<1000){
    var progressed=false;
    for(var i=0;i<remaining.length;i++){
      var n=remaining[i],ok=true;
      Object.keys(deps[n]).forEach(function(d){if(done.indexOf(d)<0)ok=false;});
      if(ok){done.push(n);remaining.splice(i,1);i--;progressed=true;}
    }
    if(!progressed){done=done.concat(remaining);break;}
  }
  return done;
}
TOOLS.push(
__lt("data-engineering/data-vault-gen",{id:"data-vault-gen",cat:"Data Engineering",name:"Data Vault 2.0 Generator (Hubs, Links, Satellites)",desc:"Design a Data Vault 2.0 model in plain lines — hubs with their business keys, links joining hubs, satellites with their attributes — and get the full DDL: hash keys, hashdiffs, load timestamps and record sources, plus the load patterns that keep a vault honest (hub inserts that never duplicate a business key, satellite inserts that only fire when the hashdiff changes). Dialect and hash function are yours to pick; the generated SQL follows the Data Vault 2.0 standard's shapes, not any vendor's template."},["sample","extras","run"]),
__lt("data-engineering/debezium-gen",{id:"debezium-gen",cat:"Data Engineering",name:"CDC / Debezium Connector Generator",desc:"Generate a ready-to-review Debezium connector for Kafka Connect — PostgreSQL, MySQL or SQL Server — with the snapshot mode, decimal handling and heartbeat set deliberately, the source-database settings the connector silently assumes, and a schema-registry compatibility note. Add the outbox pattern and the connector emits the outbox table DDL plus the Event Router SMT that turns it into clean domain events. Generation only: nothing here connects to a database."},["sample","extras","run"]),
__lt("data-engineering/streaming-gen",{id:"streaming-gen",cat:"Data Engineering",name:"Streaming Skeleton Generator (Flink SQL · Spark Structured Streaming)",desc:"A streaming job skeleton that is honest about the parts tutorials skip: watermark, checkpointing, state backend, and a sink that is not the console (unless you ask for the console). Give it the event schema once and pick Flink SQL or Spark Structured Streaming (PySpark or Scala) — the skeleton wires the Kafka source to your schema, applies the watermark, and leaves business logic in one clearly-marked place."},["sample","extras","run"])
);

TOOLS.push(
__lt("data-engineering/airflow-validator",{id:"airflow-validator",cat:"Data Engineering",name:"Airflow DAG Validator (Static)",desc:"Paste a DAG file and get the review a senior engineer gives it — statically, without running Airflow: dependency cycles found by walking every >>, <<, set_upstream and chain(), catchup traps with an estimated backfill count, missing start_date, non-deterministic datetime.now() start dates, absent SLAs, retries and tags, and tasks that are defined but never wired in. Static means it reads the code's shape: dynamic task generation (loops, TaskFlow calls whose results feed >>) is reported as far as the text allows, and the report says where it stopped being sure."},["sample","extras","run"]),
__lt("sql-and-databases/sql-explainer",{id:"sql-explainer",cat:"SQL & Databases",name:"SQL Explainer & Anti-Pattern Check",desc:"Paste a query and get two readings of it: a plain-English walk through what each clause does, and an anti-pattern pass that flags the habits that make queries slow or wrong — SELECT *, leading-wildcard LIKE, functions wrapped around filtered columns, NOT IN against a nullable column, JOINs with no ON, DISTINCT used as a dedupe band-aid, ORDER BY with no LIMIT, and writes with no WHERE. Static reading of the SQL text: it explains the query's shape and risks, never your data."},["sample","run"]),
__lt("developer/access-log-parser",{id:"access-log-parser",cat:"Developer",name:"Access Log Parser (Apache / Nginx)",desc:"Turn raw access-log lines into answers: requests by status class, the top paths and IPs, methods, bytes served, the busiest minutes, and the lines that did not parse — or export every line as JSON or CSV records for your own analysis. Common and combined log formats are recognised; the request line is split into method, path and protocol for you."},["sample","extras","run"]),
__lt("developer/json-log-filter",{id:"json-log-filter",cat:"Developer",name:"JSON Log Filter (JSONL)",desc:"Filter a JSON-lines log the way you actually triage one: by level, by a field value, and by free text — and get the matching lines back as readable JSON plus the counts that tell you whether the filter is the story (400 ERRORs) or a footnote (2). Non-JSON lines are counted, not silently dropped."},["sample","extras","run"]),
__lt("data-and-formats/parity-runner",{id:"parity-runner",cat:"Data & Formats",name:"Parity / Reconciliation Runner",desc:"The migration sign-off tool: two exports of what should be the same table — CSV or JSON — matched on your key columns, and every disagreement listed: rows only in A, rows only in B, and rows whose values differ, column by column with both values shown. Numbers can be compared with a tolerance, housekeeping columns can be ignored, and the report ends with a SHA-256 fingerprint of each side so the sign-off names exactly what was compared."},["sample","extras","run"]),
__lt("data-engineering/seeded-test-data",{id:"seeded-test-data",cat:"Data Engineering",name:"Seeded Test-Data Generator (from CREATE TABLE)",desc:"Paste a CREATE TABLE and get test rows that are reproducible — the same seed always makes the same data, so a failing test fails the same way tomorrow — with an edge-case mode that deliberately adds the rows that break pipelines: apostrophes, emoji and RTL text, maximum-length strings, NULLs in nullable columns, leap-day and year-boundary dates, and numeric extremes. Output as INSERT statements for your dialect or as CSV."},["sample","extras","run"])
);


/* ================= BATCH 47 — P1: MIGRATION DIFF ENGINE =================
   Shared by the Schema Diff tool and the ER Diagrammer's migration view.
   Given two parsed tables (p1ParseSchemaText model), produce the UP
   migration, the DOWN migration that reverses it, and the lock /
   rewrite warnings a reviewer would raise, per dialect. */
function p1TableDiff(oldT,newT,dialect){
  var tname=newT?newT.name:oldT.name;
  var up=[],down=[],warn=[];
  function q(n){return dialect==="mysql"?"`"+n+"`":'"'+n+'"';}
  if(oldT&&!newT){
    up.push("DROP TABLE "+q(tname)+";");
    down.push("-- Recreate "+tname+" from the old definition — the DOWN migration restores structure, never the dropped data.");
    warn.push("Dropping table "+tname+" destroys its data. The down migration recreates an EMPTY table.");
    return {up:up,down:down,warnings:warn};
  }
  if(!oldT&&newT){
    up.push("-- (new table "+tname+" — its CREATE TABLE is in the DDL export)");
    down.push("DROP TABLE "+q(tname)+";");
    return {up:up,down:down,warnings:warn};
  }
  var oldCols={},newCols={};
  oldT.cols.forEach(function(c){oldCols[c.name.toLowerCase()]=c;});
  newT.cols.forEach(function(c){newCols[c.name.toLowerCase()]=c;});
  newT.cols.forEach(function(c){
    var o=oldCols[c.name.toLowerCase()];
    if(!o){
      var def="ALTER TABLE "+q(tname)+" ADD COLUMN "+q(c.name)+" "+c.type+(c.notNull?" NOT NULL":"")+(c.def?" DEFAULT "+c.def:"")+";";
      up.push(def);
      down.unshift("ALTER TABLE "+q(tname)+" DROP COLUMN "+q(c.name)+";");
      if(c.notNull&&!c.def)warn.push("Adding "+c.name+" as NOT NULL with no DEFAULT: "+(dialect==="postgres"?"Postgres (11+) fills the default-free NOT NULL fast only when a DEFAULT exists — without one it rewrites/scans the whole table under an ACCESS EXCLUSIVE lock.":"existing rows need a value — most engines will reject this or backfill by full scan. Add it nullable, backfill, then set NOT NULL."));
      if(dialect==="bigquery"&&c.notNull)warn.push("BigQuery cannot add a REQUIRED column to an existing table — add it nullable, backfill, and enforce in the load, or recreate the table.");
      return;
    }
    var typeChanged=o.type.replace(/\s+/g," ").toLowerCase()!==c.type.replace(/\s+/g," ").toLowerCase();
    if(typeChanged){
      if(dialect==="postgres"){up.push("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+" TYPE "+c.type+";");down.unshift("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+" TYPE "+o.type+";");
        warn.push("Changing "+c.name+" ("+o.type+" → "+c.type+") on Postgres rewrites the whole table and holds an ACCESS EXCLUSIVE lock for the duration — on a big table this is a maintenance-window change, and incompatible casts fail mid-rewrite (add USING <expr> if the cast is not implicit).");}
      else if(dialect==="snowflake"){up.push("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+" SET DATA TYPE "+c.type+";");down.unshift("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+" SET DATA TYPE "+o.type+";");
        warn.push("Snowflake only allows widening type changes in place (longer VARCHAR, wider NUMBER precision). "+o.type+" → "+c.type+" may be rejected — the fallback is a shadow column, backfill, swap.");}
      else if(dialect==="bigquery"){up.push("-- BigQuery cannot change a column's type in place ("+o.type+" → "+c.type+"). Recreate path:","--   CREATE OR REPLACE TABLE "+q(tname)+"_new AS SELECT CAST("+q(c.name)+" AS "+c.type+") AS "+q(c.name)+", * EXCEPT("+q(c.name)+") FROM "+q(tname)+";","--   then swap names in a low-traffic window and re-point consumers.");down.unshift("-- Reverse of the recreate: rebuild the old table the same way, casting back to "+o.type+".");
        warn.push("BigQuery type change = table recreate: every consumer, grant and scheduled query on "+tname+" must be re-pointed, and the copy is billed as a full scan + write.");}
      else if(dialect==="mysql"){up.push("ALTER TABLE "+q(tname)+" MODIFY COLUMN "+q(c.name)+" "+c.type+";");down.unshift("ALTER TABLE "+q(tname)+" MODIFY COLUMN "+q(c.name)+" "+o.type+";");
        warn.push("MySQL MODIFY COLUMN on "+c.name+" typically copies the table (ALGORITHM=COPY) and blocks writes — use pt-online-schema-change or gh-ost on large tables.");}
      else{up.push("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+" "+c.type+";");down.unshift("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+" "+o.type+";");
        warn.push("SQL Server ALTER COLUMN on "+c.name+" takes a schema-modification (Sch-M) lock and can force a full data copy when size or precision shrinks.");}
    }
    if(o.notNull!==c.notNull){
      if(dialect==="postgres"){up.push("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+(c.notNull?" SET NOT NULL;":" DROP NOT NULL;"));down.unshift("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+(c.notNull?" DROP NOT NULL;":" SET NOT NULL;"));
        if(c.notNull)warn.push("SET NOT NULL on "+c.name+" scans the table to prove no NULLs exist, under lock — add a CHECK ("+c.name+" IS NOT NULL) NOT VALID first, validate it, then SET NOT NULL to keep the lock short.");}
      else if(dialect==="bigquery"){up.push("-- BigQuery cannot change nullability of "+c.name+" in place — recreate the table (see the type-change path).");warn.push("Nullability change on BigQuery = recreate. Budget for it like a type change.");}
      else{up.push("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+(c.notNull?" SET NOT NULL;":" DROP NOT NULL;"));down.unshift("ALTER TABLE "+q(tname)+" ALTER COLUMN "+q(c.name)+(c.notNull?" DROP NOT NULL;":" SET NOT NULL;"));}
    }
  });
  oldT.cols.forEach(function(c){
    if(!newCols[c.name.toLowerCase()]){
      up.push("ALTER TABLE "+q(tname)+" DROP COLUMN "+q(c.name)+";");
      down.unshift("ALTER TABLE "+q(tname)+" ADD COLUMN "+q(c.name)+" "+c.type+";  -- structure restored; the dropped data is NOT");
      warn.push("Dropping column "+c.name+" is irreversible for its data — the down migration restores an empty column. Export the column first if anything downstream might still read it.");
    }
  });
  return {up:up,down:down,warnings:warn};
}
function p1MapType(type,dialect){
  var t=type.toLowerCase();
  if(dialect==="snowflake"){
    if(/^serial|bigserial/.test(t))return "NUMBER(38,0) AUTOINCREMENT";
    if(/^(bigint|long)/.test(t))return "NUMBER(38,0)";
    if(/^(int|integer|smallint|tinyint)/.test(t))return "NUMBER(38,0)";
    if(/^(varchar|character varying|text|char|string)/.test(t))return type.toUpperCase().replace(/CHARACTER VARYING/i,"VARCHAR");
    if(/^bool/.test(t))return "BOOLEAN";
    if(/^(decimal|numeric)/.test(t))return type.toUpperCase();
    if(/^timestamp/.test(t))return "TIMESTAMP_NTZ";
    if(/^date/.test(t))return "DATE";
    if(/^double|float|real/.test(t))return "FLOAT";
    if(/json/.test(t))return "VARIANT";
    return type.toUpperCase();
  }
  if(dialect==="bigquery"){
    if(/^(bigint|long|int64)/.test(t))return "INT64";
    if(/^(int|integer|smallint|tinyint|serial)/.test(t))return "INT64";
    if(/^(varchar|character varying|text|char|string)/.test(t))return "STRING";
    if(/^bool/.test(t))return "BOOL";
    if(/^(decimal|numeric)/.test(t))return "NUMERIC";
    if(/^timestamp/.test(t))return "TIMESTAMP";
    if(/^double|float|real/.test(t))return "FLOAT64";
    if(/json/.test(t))return "JSON";
    return type.toUpperCase();
  }
  if(dialect==="mysql"){
    if(/^(varchar|character varying)/.test(t))return type.toUpperCase();
    if(/^text|string/.test(t))return "TEXT";
    if(/^bool/.test(t))return "BOOLEAN";
    if(/^timestamp/.test(t))return "DATETIME";
    if(/json/.test(t))return "JSON";
    return type.toUpperCase();
  }
  if(dialect==="sqlite"){
    if(/int/.test(t))return "INTEGER";
    if(/char|text|string|clob/.test(t))return "TEXT";
    if(/real|float|double|decimal|numeric/.test(t))return "REAL";
    if(/bool/.test(t))return "INTEGER";
    return "TEXT";
  }
  return type; /* postgres: keep the author's type text */
}
function p1ModelToDDL(model,dialect){
  var out=[];
  var order=p1TopoOrder(model);
  var byName={};model.tables.forEach(function(t){byName[t.name]=t;});
  order.forEach(function(nm){
    var t=byName[nm];if(!t)return;
    var q=function(n){return dialect==="mysql"?"`"+n+"`":'"'+n+'"';};
    var lines=t.cols.map(function(c){
      var s="  "+q(c.name)+" "+p1MapType(c.type,dialect);
      if(c.notNull)s+=" NOT NULL";
      if(c.def)s+=" DEFAULT "+c.def;
      if(c.fk)s+=" REFERENCES "+q(c.fk.table)+"("+q(c.fk.col)+")";
      return s;
    });
    var pks=t.cols.filter(function(c){return c.pk;}).map(function(c){return q(c.name);});
    if(pks.length)lines.push("  PRIMARY KEY ("+pks.join(", ")+")");
    out.push("CREATE TABLE "+q(t.name)+" (\n"+lines.join(",\n")+"\n);");
  });
  return out.join("\n\n");
}
function p1ModelToMermaid(model){
  var out=["erDiagram"];
  model.tables.forEach(function(t){
    out.push("  "+t.name.replace(/\W/g,"_")+" {");
    t.cols.forEach(function(c){
      out.push("    "+c.type.replace(/[\s()]+/g,"_")+" "+c.name+(c.pk?" PK":c.fk?" FK":""));
    });
    out.push("  }");
  });
  model.refs.forEach(function(r){
    out.push("  "+r.tt.replace(/\W/g,"_")+" ||--o{ "+r.ft.replace(/\W/g,"_")+" : \""+r.fc+"\"");
  });
  return out.join("\n");
}
function p1ModelToDBML(model){
  var out=[];
  model.tables.forEach(function(t){
    out.push("Table "+t.name+" {");
    t.cols.forEach(function(c){
      var attrs=[];
      if(c.pk)attrs.push("pk");
      if(c.notNull)attrs.push("not null");
      if(c.unique)attrs.push("unique");
      if(c.def)attrs.push("default: "+c.def);
      if(c.fk)attrs.push("ref: > "+c.fk.table+"."+c.fk.col);
      out.push("  "+c.name+" "+c.type+(attrs.length?" ["+attrs.join(", ")+"]":""));
    });
    out.push("}");
  });
  return out.join("\n\n");
}
function p1ModelDictionary(model){
  var out=["# Data dictionary",""];
  var order=p1TopoOrder(model);
  var byName={};model.tables.forEach(function(t){byName[t.name]=t;});
  order.forEach(function(nm){
    var t=byName[nm];if(!t)return;
    out.push("## "+t.name,"");
    out.push("| Column | Type | Key | Nullable | Default | References |");
    out.push("|---|---|---|---|---|---|");
    t.cols.forEach(function(c){
      out.push("| "+c.name+" | "+c.type+" | "+(c.pk?"PK":c.fk?"FK":"")+(c.unique?" UQ":"")+" | "+(c.notNull?"no":"yes")+" | "+(c.def||"")+" | "+(c.fk?c.fk.table+"."+c.fk.col:"")+" |");
    });
    out.push("");
  });
  if(model.refs.length){
    out.push("## Relationships","");
    model.refs.forEach(function(r){out.push("- "+r.ft+"."+r.fc+" → "+r.tt+"."+r.tc);});
    out.push("");
  }
  out.push("## Load / delete order","");
  out.push("Insert parents before children: "+order.join(" → "));
  out.push("Delete in the reverse order: "+order.slice().reverse().join(" → "));
  out.push("");
  var anomalies=[];
  model.tables.forEach(function(t){
    if(!t.cols.some(function(c){return c.pk;}))anomalies.push(t.name+" has no primary key — upserts and SCD2 merges have nothing stable to join on.");
    t.cols.forEach(function(c){
      if(c.fk&&!byName[c.fk.table])anomalies.push(t.name+"."+c.name+" references "+c.fk.table+", which is not in this schema — a dangling FK or a table outside the model.");
      else if(c.fk){var tt=byName[c.fk.table];if(tt&&!tt.cols.some(function(x){return x.name===c.fk.col;}))anomalies.push(t.name+"."+c.name+" references "+c.fk.table+"."+c.fk.col+", but that column does not exist.");}
    });
  });
  out.push("## Anomalies worth a second look","");
  if(anomalies.length)anomalies.forEach(function(a){out.push("- "+a);});
  else out.push("- None found by these checks (no PK, dangling FK, missing referenced column).");
  return out.join("\n");
}
TOOLS.push(
__lt("data-engineering/er-diagrammer",{id:"er-diagrammer",cat:"Data Engineering",name:"ER Diagrammer & Data Dictionary",desc:"Paste a schema as DBML, SQL CREATE TABLE statements or Prisma models and get the whole modelling workbench: a drawn ER diagram (download as SVG or PNG), the data dictionary as Markdown, and exports as Mermaid, DBML or DDL for five dialects. Paste a second, newer schema and it also writes the migration between the two — ALTER statements up and down, with lock warnings. Parsed and drawn entirely in this tab; the notation handling is written in-house from the public DBML spec, not lifted from any diagram tool."},["noInput","widget","extras","hideTextUI"])
);
function erdLayout(model){
  var byName={};model.tables.forEach(function(t){byName[t.name]=t;});
  var depth={};
  model.tables.forEach(function(t){depth[t.name]=0;});
  var changed=true,guard=0;
  while(changed&&guard++<50){
    changed=false;
    model.refs.forEach(function(r){
      if(depth[r.ft]!==undefined&&depth[r.tt]!==undefined&&depth[r.ft]<=depth[r.tt]){depth[r.ft]=depth[r.tt]+1;changed=true;}
    });
  }
  var cols={};
  model.tables.forEach(function(t){var d=depth[t.name];(cols[d]=cols[d]||[]).push(t);});
  var BW=250,HH=30,RH=21,PAD=14,GX=110,GY=30;
  var pos={},maxX=0,maxY=0;
  Object.keys(cols).forEach(function(d){
    var x=PAD+(+d)*(BW+GX),y=PAD;
    cols[d].forEach(function(t){
      var h=HH+t.cols.length*RH+8;
      pos[t.name]={x:x,y:y,w:BW,h:h};
      y+=h+GY;
    });
    maxX=Math.max(maxX,x+BW);maxY=Math.max(maxY,y);
  });
  return {pos:pos,w:maxX+PAD,h:maxY+PAD};
}
function erdRenderSVG(model){
  var L=erdLayout(model);
  var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+L.w+'" height="'+L.h+'" viewBox="0 0 '+L.w+' '+L.h+'" font-family="ui-monospace, Menlo, Consolas, monospace">';
  model.refs.forEach(function(r){
    var a=L.pos[r.tt],b=L.pos[r.ft];if(!a||!b)return;
    var x1=a.x+a.w,y1=a.y+20,x2=b.x,y2=b.y+20;
    var mx=Math.max(30,(x2-x1)/2);
    s+='<path d="M'+x1+' '+y1+' C '+(x1+mx)+' '+y1+', '+(x2-mx)+' '+y2+', '+x2+' '+y2+'" fill="none" stroke="var(--pink,#f2517c)" stroke-width="2"/>';
    s+='<circle cx="'+x1+'" cy="'+y1+'" r="3.5" fill="var(--pink,#f2517c)"/>';
    s+='<path d="M'+x2+' '+y2+' l -9 -4.5 v 9 z" fill="var(--pink,#f2517c)"/>';
    s+='<text x="'+((x1+x2)/2)+'" y="'+((y1+y2)/2-5)+'" font-size="10.5" fill="var(--ink-2,#7d6c57)" text-anchor="middle">'+esc(r.fc)+'</text>';
  });
  model.tables.forEach(function(t){
    var p=L.pos[t.name];if(!p)return;
    s+='<g><rect x="'+(p.x+4)+'" y="'+(p.y+4)+'" width="'+p.w+'" height="'+p.h+'" rx="10" fill="var(--ink,#26190e)" opacity="0.85"/>';
    s+='<rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" rx="10" fill="var(--paper,#fffdf7)" stroke="var(--ink,#26190e)" stroke-width="2"/>';
    s+='<path d="M'+p.x+' '+(p.y+30)+' h '+p.w+'" stroke="var(--ink,#26190e)" stroke-width="2"/>';
    s+='<text x="'+(p.x+10)+'" y="'+(p.y+20)+'" font-size="13.5" font-weight="700" fill="var(--ink,#26190e)">'+esc(t.name)+'</text>';
    t.cols.forEach(function(c,i){
      var y=p.y+30+i*21;
      s+='<text x="'+(p.x+10)+'" y="'+(y+15)+'" font-size="11.5" fill="var(--ink,#26190e)">'+esc(c.name)+'</text>';
      s+='<text x="'+(p.x+128)+'" y="'+(y+15)+'" font-size="10.5" fill="var(--ink-2,#7d6c57)">'+esc(c.type)+'</text>';
      var tag=c.pk?"PK":c.fk?"FK":c.unique?"UQ":"";
      if(tag)s+='<text x="'+(p.x+p.w-26)+'" y="'+(y+15)+'" font-size="10" font-weight="700" fill="'+(c.pk?"var(--teal,#0e7a5f)":"var(--pink,#f2517c)")+'">'+tag+'</text>';
      if(c.notNull)s+='<text x="'+(p.x+p.w-46)+'" y="'+(y+15)+'" font-size="9.5" fill="var(--ink-2,#7d6c57)">NN</text>';
    });
    s+='</g>';
  });
  s+='</svg>';
  return s;
}
function initErdStudio(){
  var d={model:null};WIDGET.data.erd=d;
  function parse(){
    var fmt=($("erdFmt")&&$("erdFmt").value)||"auto";
    try{d.model=p1ParseSchemaText($("erdIn").value,fmt);}
    catch(e){$("erdMsg").textContent=e.message;$("erdMsg").className="msg err";return null;}
    $("erdMsg").textContent=d.model.tables.length+" tables, "+d.model.refs.length+" relationships parsed.";
    $("erdMsg").className="msg ok";
    return d.model;
  }
  function draw(){
    var m=parse();if(!m)return;
    $("erdCanvas").innerHTML=erdRenderSVG(m);
  }
  $("erdRender").addEventListener("click",draw);
  $("erdSvg").addEventListener("click",function(){
    var m=parse();if(!m)return;
    dlBlob(new Blob([erdRenderSVG(m)],{type:"image/svg+xml"}),"er-diagram.svg");
  });
  $("erdPng").addEventListener("click",function(){
    var m=parse();if(!m)return;
    var svg=erdRenderSVG(m).replace(/var\(--paper,#fffdf7\)/g,"#fffdf7").replace(/var\(--ink,#26190e\)/g,"#26190e").replace(/var\(--ink-2,#7d6c57\)/g,"#7d6c57").replace(/var\(--pink,#f2517c\)/g,"#f2517c").replace(/var\(--teal,#0e7a5f\)/g,"#0e7a5f");
    var img=new Image();
    img.onload=function(){
      var cv=document.createElement("canvas");cv.width=img.width*2;cv.height=img.height*2;
      var ctx=cv.getContext("2d");ctx.fillStyle="#fffdf7";ctx.fillRect(0,0,cv.width,cv.height);ctx.scale(2,2);ctx.drawImage(img,0,0);
      cv.toBlob(function(b){if(b)dlBlob(b,"er-diagram.png");},"image/png");
    };
    img.onerror=function(){$("erdMsg").textContent="The PNG render failed in this browser — the SVG download is the same diagram in vector form.";$("erdMsg").className="msg err";};
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-erd-exp]"),function(btn){
    btn.addEventListener("click",function(){
      var kind=btn.getAttribute("data-erd-exp");
      var m=parse();if(!m)return;
      var dialect=($("erdDialect")&&$("erdDialect").value)||"postgres";
      if(kind==="dictionary")$("erdOut").value=p1ModelDictionary(m);
      else if(kind==="mermaid")$("erdOut").value=p1ModelToMermaid(m);
      else if(kind==="dbml")$("erdOut").value=p1ModelToDBML(m);
      else if(kind==="ddl")$("erdOut").value=p1ModelToDDL(m,dialect);
      else if(kind==="diff"){
        var t2=($("erdIn2").value||"").trim();
        if(!t2){$("erdMsg").textContent="Paste the newer schema in the second box first.";$("erdMsg").className="msg err";return;}
        var m2;try{m2=p1ParseSchemaText(t2,($("erdFmt")&&$("erdFmt").value)||"auto");}catch(e){$("erdMsg").textContent=e.message;$("erdMsg").className="msg err";return;}
        var oldBy={},newBy={};
        m.tables.forEach(function(t){oldBy[t.name]=t;});m2.tables.forEach(function(t){newBy[t.name]=t;});
        var up=[],down=[],warn=[];
        Object.keys(newBy).forEach(function(nm){
          var dd=p1TableDiff(oldBy[nm]||null,newBy[nm],dialect);
          if(oldBy[nm]){up=up.concat(dd.up);down=dd.down.concat(down);warn=warn.concat(dd.warnings);}
          else{up.push("CREATE TABLE "+nm+" (…);  -- full definition in the DDL export");down.unshift("DROP TABLE "+nm+";");}
        });
        Object.keys(oldBy).forEach(function(nm){
          if(!newBy[nm]){var dd2=p1TableDiff(oldBy[nm],null,dialect);up=up.concat(dd2.up);down=dd2.down.concat(down);warn=warn.concat(dd2.warnings);}
        });
        var out=["-- MIGRATION — UP ("+dialect+")",""].concat(up.length?up:["-- No structural differences."]);
        out.push("","-- MIGRATION — DOWN (reverses UP, in order)","");
        out=out.concat(down.length?down:["-- Nothing to reverse."]);
        if(warn.length){out.push("","-- ⚠ LOCK & SAFETY WARNINGS");warn.forEach(function(w){out.push("-- • "+w);});}
        $("erdOut").value=out.join("\n");
      }
    });
  });
  draw();
}

TOOLS.push(
__lt("data-engineering/sql-lineage",{id:"sql-lineage",cat:"Data Engineering",name:"Lineage Diagrammer (SQL & dbt)",desc:"Paste the SQL of a small pipeline — CREATE TABLE AS, INSERT INTO … SELECT, views, dbt ref() and source() calls included — and get the lineage a catalog would draw: the table graph, column-level lineage (which source column feeds which target column), the safe execution order, a what-if impact analysis for any table, and a PII trace showing where sensitive columns flow. Parsed statically in this tab: no dbt run, no warehouse, no manifest file needed."},["noInput","widget","extras"])
);
function p1ParseLineage(sql){
  /* Strip block comments first; line comments are stripped after string
     literals are masked below, so '--' inside a literal cannot eat SQL. */
  var noBlock=String(sql||"").replace(/\/\*[\s\S]*?\*\//g," ");
  var stmts=p1SplitTop(noBlock,";").map(function(x){return x.trim();}).filter(Boolean);
  var tables={}; /* canonicalName -> {up:{}, cols:{tcol:[{table,col}]}, star:bool} */
  var canon={}; /* lower -> first-seen display name (case duplicates merge) */
  function canonName(nm){
    var clean=p1CleanName(nm);if(!clean)return clean;
    var key=clean.toLowerCase();
    if(!canon[key])canon[key]=clean;
    return canon[key];
  }
  function node(nm){nm=canonName(nm);if(!tables[nm])tables[nm]={up:{},cols:{},star:false};return tables[nm];}
  stmts.forEach(function(st){
    /* dbt config/jinja first (ref/source names live in string literals) */
    var plain=st.replace(/\{\{\s*config\([\s\S]*?\)\s*\}\}/gi," ")
      .replace(/\{\{\s*ref\(\s*'([^']+)'\s*(?:,[^)]*)?\)\s*\}\}/gi,"$1")
      .replace(/\{\{\s*source\(\s*'([^']+)'\s*,\s*'([^']+)'\s*\)\s*\}\}/gi,"$1.$2")
      .replace(/\{\{[\s\S]*?\}\}/g," ")
      .replace(/\{%[\s\S]*?%\}/g," ");
    /* Mask string literals so 'a; from fake_table' invents no table,
       then strip line comments. */
    plain=plain.replace(/'(?:[^']|'')*'/g,"''").replace(/--.*$/gm," ");
    var target=null,insertCols=null;
    var m=/create\s+(?:or\s+replace\s+)?(?:temp\s+|temporary\s+)?(?:table|view)\s+([\w."]+)\s+as/i.exec(plain);
    if(m)target=canonName(m[1]);
    if(!target){m=/insert\s+into\s+([\w."]+)\s*(?:\(([^)]*)\))?/i.exec(plain);if(m){target=canonName(m[1]);if(m[2])insertCols=m[2].split(",").map(function(x){return p1CleanName(x.trim());});}}
    if(!target){m=/merge\s+into\s+([\w."]+)/i.exec(plain);if(m)target=canonName(m[1]);}
    if(!target&&/\bselect\b/i.test(plain))target="(this model)"; /* bare dbt model SQL */
    if(!target)return;
    var tn=node(target);
    var ctes={};var cm;var cre=/(\w+)\s+as\s*\(/gi;
    while((cm=cre.exec(plain))!==null)ctes[cm[1].toLowerCase()]=1;
    var aliasToTable={};
    var upstreams={};
    function regUp(name,alias){
      var nm=canonName(name);
      if(!nm||ctes[nm.toLowerCase()]||nm.toLowerCase()===target.toLowerCase())return;
      upstreams[nm]=1;tn.up[nm]=1;node(nm);
      if(alias)aliasToTable[alias.toLowerCase()]=nm;
      aliasToTable[nm.toLowerCase()]=nm;
    }
    var fre=/(?:from|join)\s+([\w."]+)(?:\s+(?:as\s+)?(?!(?:on|where|group|order|left|right|inner|outer|full|cross|join|union|having|limit|qualify|window)\b)(\w+))?/gi,fm;
    while((fm=fre.exec(plain))!==null){
      var nm=fm[1];
      if(/^(select|values|unnest|lateral)$/i.test(nm))continue;
      regUp(nm,fm[2]&&!/^(on|where|group|order|left|right|inner|outer|full|cross|join|union)$/i.test(fm[2])?fm[2]:null);
    }
    /* Column lineage from every SELECT list (CTEs included), merging:
       an explicit upstream attribution beats a later '?' from a CTE hop,
       and SELECT * is recorded as star instead of fake columns. */
    var selRe=/\bselect\b([\s\S]*?)\bfrom\b/gi,selM,selIx=0,selList=[];
    while((selM=selRe.exec(plain))!==null)selList.push(selM);
    selList.forEach(function(selM,selPos){
      selIx=selPos+1;
      /* Upstreams scoped to this SELECT's segment (CTE body vs outer
         query), so a bare column in a single-upstream CTE is attributed
         even when the outer query joins several tables. */
      var seg=plain.slice(selM.index,selPos+1<selList.length?selList[selPos+1].index:plain.length);
      var localAlias={},localUps=[],lfre=/(?:from|join)\s+([\w."]+)(?:\s+(?:as\s+)?(?!(?:on|where|group|order|left|right|inner|outer|full|cross|join|union|having|limit|qualify|window)\b)(\w+))?/gi,lfm;
      while((lfm=lfre.exec(seg))!==null){
        var lnm=canonName(lfm[1]);
        if(/^(select|values|unnest|lateral)$/i.test(lnm))continue;
        if(lfm[2])localAlias[lfm[2].toLowerCase()]=lnm;
        localAlias[lnm.toLowerCase()]=lnm;
        if(!ctes[lnm.toLowerCase()]&&localUps.indexOf(lnm)<0)localUps.push(lnm);
      }
      var items=p1SplitTop(selM[1],",");
      items.forEach(function(item,ix){
        var it=item.trim();if(!it||/^distinct$/i.test(it))return;
        it=it.replace(/^distinct\s+/i,"").replace(/^all\s+/i,"");
        if(it==="*"||/^[\w"]+\.\*$/.test(it)){tn.star=true;return;}
        var targetCol=null;
        var asM=/\bas\s+([\w"]+)\s*$/i.exec(it);
        if(asM)targetCol=p1CleanName(asM[1]);
        else{
          var bare=/^([\w"]+)\.([\w"]+)$/.exec(it)||/^([\w"]+)$/.exec(it);
          if(bare)targetCol=p1CleanName(bare[2]||bare[1]);
          else{
            var tail=/([\w"]+)\s+([\w"]+)\s*$/.exec(it);
            if(tail&&/\./.test(tail[1]))targetCol=p1CleanName(tail[2]);
          }
        }
        if(selIx===1&&insertCols&&insertCols[ix])targetCol=insertCols[ix];
        if(!targetCol)targetCol="(expression "+(ix+1)+")";
        var srcs=[];
        var qre=/([\w"]+)\.([\w"]+)/g,qm;
        var exprPart=asM?it.slice(0,asM.index):it;
        while((qm=qre.exec(exprPart))!==null){
          var al=qm[1].toLowerCase(),srcT=localAlias[al]||aliasToTable[al]||null,srcC=p1CleanName(qm[2]);
          if(srcT&&ctes[String(srcT).toLowerCase()]){
            var hop=(tn.cols[srcC]||[]).filter(function(x){return x.table;})[0];
            if(hop){srcT=hop.table;srcC=hop.col;}else srcT=null;
          }
          srcs.push({table:srcT,col:srcC});
        }
        if(!srcs.length){
          var bareCol=/^([\w"]+)$/.exec(it.replace(/\bas\s+[\w"]+$/i,"").trim());
          if(bareCol){
            var bc=p1CleanName(bareCol[1]);
            var known=(tn.cols[bc]||[]).filter(function(x){return x.table;})[0];
            if(localUps.length===1)srcs.push({table:localUps[0],col:bc});
            else if(known)srcs.push({table:known.table,col:known.col});
            else if(localUps.length>1)srcs.push({table:null,col:bc});
          }
          else if(localUps.length===1){
            /* Expression over one upstream, e.g. sum(total) as
               lifetime_value: attribute the first column identifier
               that is not a function name or keyword. */
            var idre=/([A-Za-z_]\w*)(\s*\()?/g,idm;
            while((idm=idre.exec(exprPart))!==null){
              if(idm[2])continue;
              if(/^(case|when|then|else|end|and|or|not|null|true|false|distinct|as|cast|interval)$/i.test(idm[1]))continue;
              srcs.push({table:localUps[0],col:p1CleanName(idm[1])});break;
            }
          }
        }
        if(srcs.length){
          var prev=tn.cols[targetCol];
          var prevKnown=prev&&prev.some(function(x){return x.table;});
          var newKnown=srcs.some(function(x){return x.table;});
          if(!prev||(newKnown&&!prevKnown))tn.cols[targetCol]=srcs;
        }
      });
    });
  });
  return tables;
}
function p1LineageOrder(tables){
  var names=Object.keys(tables),indeg={},down={};
  names.forEach(function(n){indeg[n]=0;down[n]=[];});
  names.forEach(function(n){Object.keys(tables[n].up).forEach(function(u){if(tables[u]){indeg[n]++;down[u].push(n);}});});
  var queue=names.filter(function(n){return indeg[n]===0;}),order=[],seen={};
  for(var qi=0;qi<queue.length;qi++){
    var n=queue[qi];order.push(n);seen[n]=1;
    down[n].forEach(function(t){if(--indeg[t]===0)queue.push(t);});
  }
  names.forEach(function(n){if(!seen[n])order.push(n);}); /* cycle leftovers last */
  return order;
}
function p1Downstream(tables,start){
  var down={};
  Object.keys(tables).forEach(function(t){
    Object.keys(tables[t].up).forEach(function(u){(down[u]=down[u]||[]).push(t);});
  });
  var seen={},queue=[start],out=[];
  for(var qi=0;qi<queue.length;qi++){
    (down[queue[qi]]||[]).forEach(function(t){
      if(!seen[t]){seen[t]=1;out.push(t);queue.push(t);}
    });
  }
  return out;
}
var P1_PII_RE=/(email|phone|mobile|ssn|social_security|aadhaar|aadhar|\bpan\b|passport|credit_?card|card_?number|\bcvv\b|iban|bank_?account|salary|payroll|dob|birth|address|first_?name|last_?name|full_?name|customer_?name|patient)/i;
function initLineage(){
  var d={tables:null};WIDGET.data.lin=d;
  function build(){
    var sql=$("linIn").value;
    var tables;
    try{tables=p1ParseLineage(sql);}catch(e){$("linMsg").textContent=e.message;$("linMsg").className="msg err";return;}
    var names=Object.keys(tables);
    if(!names.length){$("linMsg").textContent="No CREATE TABLE AS / INSERT INTO … SELECT / MERGE / dbt model SELECT statements found — lineage needs statements that read sources.";$("linMsg").className="msg err";return;}
    d.tables=tables;
    $("linMsg").textContent=names.length+" tables in the graph.";$("linMsg").className="msg ok";
    /* graph */
    var order=p1LineageOrder(tables);
    var depth={};names.forEach(function(n){depth[n]=0;});
    var changed=true,g=0;
    while(changed&&g++<=names.length){changed=false;names.forEach(function(n){Object.keys(tables[n].up).forEach(function(u){if(depth[u]!==undefined&&depth[n]<=depth[u]){depth[n]=depth[u]+1;changed=true;}});});}
    var linCycle=changed;
    var layers={};names.forEach(function(n){(layers[depth[n]]=layers[depth[n]]||[]).push(n);});
    var BW=190,BH=44,GX=80,GY=22,PAD=14,pos={},maxX=0,maxY=0;
    Object.keys(layers).forEach(function(dp){
      var x=PAD+(+dp)*(BW+GX),y=PAD;
      layers[dp].forEach(function(n){pos[n]={x:x,y:y};y+=BH+GY;});
      maxX=Math.max(maxX,x+BW);maxY=Math.max(maxY,y);
    });
    var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+(maxX+PAD)+'" height="'+(maxY+PAD)+'" viewBox="0 0 '+(maxX+PAD)+' '+(maxY+PAD)+'" font-family="ui-monospace, Menlo, Consolas, monospace">';
    names.forEach(function(n){Object.keys(tables[n].up).forEach(function(u){
      if(!pos[u]||!pos[n])return;
      var x1=pos[u].x+BW,y1=pos[u].y+BH/2,x2=pos[n].x,y2=pos[n].y+BH/2,mx=Math.max(26,(x2-x1)/2);
      s+='<path d="M'+x1+' '+y1+' C '+(x1+mx)+' '+y1+', '+(x2-mx)+' '+y2+', '+x2+' '+y2+'" fill="none" stroke="var(--teal,#0e7a5f)" stroke-width="2"/><path d="M'+x2+' '+y2+' l -9 -4.5 v 9 z" fill="var(--teal,#0e7a5f)"/>';
    });});
    names.forEach(function(n){
      var p=pos[n],isTarget=Object.keys(tables[n].cols).length>0||names.some(function(x){return tables[x].up[n];})===false&&Object.keys(tables[n].up).length>0;
      s+='<g><rect x="'+(p.x+3)+'" y="'+(p.y+3)+'" width="'+BW+'" height="'+BH+'" rx="9" fill="var(--ink,#26190e)" opacity="0.85"/><rect x="'+p.x+'" y="'+p.y+'" width="'+BW+'" height="'+BH+'" rx="9" fill="var(--paper,#fffdf7)" stroke="var(--ink,#26190e)" stroke-width="2"/><text x="'+(p.x+10)+'" y="'+(p.y+27)+'" font-size="12.5" font-weight="700" fill="var(--ink,#26190e)">'+esc(n.length>24?n.slice(0,23)+"…":n)+'</text></g>';
    });
    s+='</svg>';
    $("linGraph").innerHTML=s;
    var sel=$("linImpact");sel.innerHTML=names.map(function(n){return '<option value="'+esc(n)+'">'+esc(n)+'</option>';}).join("");
    /* report */
    var out=[linCycle?"EXECUTION ORDER (⚠ contains a cycle — NOT a safe build sequence)":"EXECUTION ORDER (safe build sequence)","  "+order.join(" → ")];
    if(linCycle)out.push("","⚠ CYCLE: these statements depend on each other in a loop, so no execution order satisfies every edge. Check for a table reading its own output (directly or through another table).");
    out.push("","COLUMN LINEAGE (target ← sources)");
    var anyCol=false;
    order.forEach(function(n){
      var cols=tables[n].cols,cks=Object.keys(cols);
      if(!cks.length)return;anyCol=true;
      out.push("  "+n+":");
      cks.forEach(function(c){
        out.push("    "+c+"  ←  "+cols[c].map(function(sc){return (sc.table?sc.table:"?")+"."+sc.col;}).join(", "));
      });
    });
    if(!anyCol)out.push("  (No column mapping could be read — the SELECT lists use expressions this static pass cannot attribute. Table lineage above is still exact.)");
    out.push("","PII TRACE (columns whose names look sensitive, and where they land)");
    var piiFound=false;
    order.forEach(function(n){
      Object.keys(tables[n].cols).forEach(function(c){
        var hit=P1_PII_RE.test(c)||tables[n].cols[c].some(function(sc){return P1_PII_RE.test(sc.col);});
        if(hit){piiFound=true;var down=p1Downstream(tables,n);out.push("  ⚠ "+n+"."+c+" — flows further into: "+(down.length?down.join(", "):"(nothing downstream in this pipeline)")); }
      });
    });
    if(!piiFound)out.push("  No column names matched the PII patterns (email, phone, ssn, card, iban, salary, dob, address, names…). Name-based only: a column called field_7 can still hold PII.");
    out.push("","Static limits: dynamic SQL, macros beyond ref/source, and SELECT * are followed as far as the text allows — * expands to 'unknown columns' here, which is itself a finding worth fixing in the model.");
    $("linOut").value=out.join("\n");
  }
  $("linRun").addEventListener("click",build);
  $("linImpactBtn").addEventListener("click",function(){
    if(!d.tables){build();if(!d.tables)return;}
    var start=$("linImpact").value;
    var down=p1Downstream(d.tables,start);
    var colsDown={};
    down.forEach(function(n){Object.keys(d.tables[n].cols).forEach(function(c){d.tables[n].cols[c].forEach(function(sc){if(sc.table===start||down.indexOf(sc.table)>=0)colsDown[n+"."+c]=1;});});});
    var prev=$("linOut").value;
    var rep=["WHAT-IF: "+start+" changes or breaks","Directly and transitively downstream: "+(down.length?down.join(", "):"nothing — it is a leaf in this pipeline."),"Affected downstream columns: "+(Object.keys(colsDown).length?Object.keys(colsDown).join(", "):"none mapped"),down.length?"Blast radius: "+down.length+" of "+Object.keys(d.tables).length+" tables.":"This table feeds nothing else here — the safest kind to change."].join("\n");
    $("linOut").value=rep+"\n\n———\n"+prev;
  });
  build();
}


/* ================= BATCH 47 — P1: PARQUET / AVRO / FEATHER READERS =================
   Pure-JS readers written from the format specifications (Apache
   Parquet format + Thrift compact protocol; Apache Avro OCF; Apache
   Arrow IPC / Feather V2 + flatbuffers). No library code lifted — the
   specs are public and these readers implement the parts the viewer
   needs: footer/schema, statistics, and a first-row-group preview for
   the encodings real writers emit (PLAIN, dictionary, RLE levels;
   UNCOMPRESSED and SNAPPY pages; GZIP via the browser's own stream). */
function thriftReader(u8){
  var pos=0;
  function varint(){
    var result=0n,shift=0n;
    while(true){
      if(pos>=u8.length)throw new Error("Truncated file — the metadata runs past the end of the data.");
      var b=u8[pos++];result|=BigInt(b&0x7f)<<shift;if(!(b&0x80))break;shift+=7n;
      if(shift>70n)throw new Error("Corrupt metadata — varint is implausibly long.");
    }
    return result;
  }
  function zigzag(n){return (n>>1n)^(-(n&1n));}
  function readVal(type){
    switch(type){
      case 1:return true;case 2:return false;
      case 3:if(pos>=u8.length)throw new Error("Truncated file — the metadata runs past the end of the data.");var b=u8[pos++];return b>127?b-256:b;
      case 4:case 5:case 6:return zigzag(varint());
      case 7:if(pos+8>u8.length)throw new Error("Truncated file — the metadata runs past the end of the data.");var dv=new DataView(u8.buffer,u8.byteOffset+pos,8);pos+=8;return dv.getFloat64(0,true);
      case 8:var len=Number(varint());if(len<0||pos+len>u8.length)throw new Error("Truncated file — a metadata field claims "+len+" bytes past the end of the data.");var out=u8.slice(pos,pos+len);pos+=len;return out;
      case 9:case 10:{
        if(pos>=u8.length)throw new Error("Truncated file — the metadata runs past the end of the data.");
        var hb=u8[pos++];var et=hb&0x0f;var count=hb>>4;
        if(count===15)count=Number(varint());
        if(count<0||count>10000000)throw new Error("Corrupt metadata — implausible list length "+count+".");
        var arr=[];for(var i=0;i<count;i++)arr.push(readVal(et));
        return arr;
      }
      case 11:{
        var sz=Number(varint());var map={};
        if(sz<0||sz>1000000)throw new Error("Corrupt metadata — implausible map size "+sz+".");
        if(sz>0){if(pos>=u8.length)throw new Error("Truncated file — the metadata runs past the end of the data.");var kh=u8[pos++];var kt=kh>>4,vt=kh&0x0f;for(var j=0;j<sz;j++){var k=readVal(kt);map[String(k)]=readVal(vt);}}
        return map;
      }
      case 12:return readStruct();
    }
    return null;
  }
  function readStruct(){
    var obj={},lastId=0,fields=0;
    while(true){
      if(pos>=u8.length)throw new Error("Truncated file — the metadata runs past the end of the data.");
      if(++fields>100000)throw new Error("Corrupt metadata — implausible field count.");
      var hb=u8[pos++];
      if(hb===0)break;
      var delta=hb>>4,ftype=hb&0x0f,fid;
      if(delta===0){fid=Number(zigzag(varint()));}
      else fid=lastId+delta;
      lastId=fid;
      if(ftype===1)obj[fid]=true;
      else if(ftype===2)obj[fid]=false;
      else obj[fid]=readVal(ftype);
    }
    return obj;
  }
  return {readStruct:readStruct,readVal:readVal,pos:function(){return pos;},setPos:function(p){pos=p;}};
}
function snappyDecompress(u8){
  var pos=0;
  function varint(){var r=0,s=0;while(true){var b=u8[pos++];r|=(b&0x7f)<<s;if(!(b&0x80))break;s+=7;}return r;}
  var totalLen=varint();
  var out=new Uint8Array(totalLen);var op=0;
  while(pos<u8.length){
    var tag=u8[pos++],type=tag&3;
    if(type===0){
      var len=tag>>2;
      if(len>=60){var nb=len-59;len=0;for(var i=0;i<nb;i++)len|=u8[pos++]<<(8*i);len+=1;}
      else len+=1;
      out.set(u8.slice(pos,pos+len),op);pos+=len;op+=len;
    }else{
      var clen,off;
      if(type===1){clen=4+((tag>>2)&7);off=u8[pos++];}
      else if(type===2){clen=(tag>>2)+1;off=u8[pos]|(u8[pos+1]<<8);pos+=2;}
      else{clen=(tag>>2)+1;off=(u8[pos]|(u8[pos+1]<<8)|(u8[pos+2]<<16)|(u8[pos+3]<<24))>>>0;pos+=4;}
      if(off<=0||off>op)throw new Error("snappy: bad offset");
      for(var j=0;j<clen;j++){out[op]=out[op-off];op++;}
    }
  }
  if(op!==totalLen)throw new Error("snappy: length mismatch");
  return out;
}
function rleDecode(u8,count,bitWidth){
  var out=[],pos=0;
  function varint(){var r=0,s=0;while(true){var b=u8[pos++];r|=(b&0x7f)<<s;if(!(b&0x80))break;s+=7;if(s>63)break;}return r;}
  var byteLen=Math.ceil(bitWidth/8);
  while(out.length<count&&pos<u8.length){
    var header=varint();
    if((header&1)===0){
      var run=header>>>1;var v=0;
      for(var i=0;i<byteLen;i++)v|=u8[pos++]<<(8*i);
      for(var j=0;j<run&&out.length<count;j++)out.push(v);
    }else{
      var groups=header>>>1;
      var totalBits=groups*8*bitWidth;var totalBytes=Math.ceil(totalBits/8);
      var mask=bitWidth===32?0xffffffff:(1<<bitWidth)-1;
      var bitPos=0;
      for(var k=0;k<groups*8&&out.length<count;k++){
        var byteIdx=pos+(bitPos>>3);var shift=bitPos&7;
        var val=0;
        var bitsLeft=bitWidth,curShift=0,bi=byteIdx,sh=shift;
        while(bitsLeft>0){
          var avail=8-sh;var take=Math.min(avail,bitsLeft);
          val|=(((u8[bi]||0)>>sh)&((1<<take)-1))<<curShift;
          curShift+=take;bitsLeft-=take;bi++;sh=0;
        }
        out.push(val&mask);
        bitPos+=bitWidth;
      }
      pos+=totalBytes;
    }
  }
  return out;
}
var PQ_TYPES=["BOOLEAN","INT32","INT64","INT96","FLOAT","DOUBLE","BYTE_ARRAY","FIXED_LEN_BYTE_ARRAY"];
var PQ_CODECS=["UNCOMPRESSED","SNAPPY","GZIP","LZO","BROTLI","LZ4","ZSTD","LZ4_RAW"];
var PQ_ENCODINGS={0:"PLAIN",2:"PLAIN_DICTIONARY",3:"RLE",4:"BIT_PACKED",5:"DELTA_BINARY_PACKED",7:"DELTA_BYTE_ARRAY",8:"RLE_DICTIONARY",9:"BYTE_STREAM_SPLIT"};
function pqLogicalName(se){
  var lt=se[10];
  if(lt&&typeof lt==="object"){
    if(lt[1])return "STRING";
    if(lt[5])return "DECIMAL("+(lt[5][2]!==undefined?Number(lt[5][2]):0)+","+(lt[5][1]!==undefined?Number(lt[5][1]):0)+")";
    if(lt[6])return "DATE";
    if(lt[8]){var unit=lt[8][2];var u=unit&&unit[1]!==undefined?"ms":unit&&unit[2]!==undefined?"µs":"ns";return "TIMESTAMP("+u+")";}
    if(lt[10])return "INT_"+(lt[10][1]!==undefined?Number(lt[10][1]):64)+(lt[10][2]?"":"_unsigned");
    if(lt[3])return "LIST";
    if(lt[2])return "MAP";
    if(lt[12])return "JSON";
    if(lt[4])return "ENUM";
  }
  var ct=se[6];
  var conv={0:"UTF8",1:"MAP",2:"LIST",3:"MAP_KEY_VALUE",4:"ENUM",5:"DECIMAL",6:"DATE",7:"TIME_MILLIS",8:"TIME_MICROS",10:"TIMESTAMP_MILLIS",11:"TIMESTAMP_MICROS",12:"UINT_8",13:"UINT_16",14:"UINT_32",15:"UINT_64",16:"INT_8",17:"INT_16",18:"INT_32",19:"INT_64",20:"JSON",21:"BSON",22:"INTERVAL"};
  if(ct!==undefined&&conv[Number(ct)])return conv[Number(ct)];
  return null;
}
function pqParse(u8){
  if(u8.length<12)throw new Error("Too small to be a Parquet file.");
  var tail=new TextDecoder().decode(u8.slice(u8.length-4));
  var head=new TextDecoder().decode(u8.slice(0,4));
  if(head!=="PAR1")throw new Error("Not a Parquet file — the PAR1 magic is missing at the start.");
  if(tail!=="PAR1")throw new Error("This Parquet file looks truncated — the closing PAR1 magic is missing, so its footer (schema and row counts) is gone.");
  var dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  var footerLen=dv.getUint32(u8.length-8,true);
  if(footerLen<=0||footerLen>u8.length-12)throw new Error("This Parquet file looks truncated or corrupt — its footer length ("+footerLen+") does not fit inside the file.");
  var r=thriftReader(u8.slice(u8.length-8-footerLen,u8.length-8));
  var meta=r.readStruct();
  /* schema tree walk */
  var schemaList=meta[2]||[];
  var leaves=[],idx=0;
  function walk(childrenLeft,path,defMax,repMax){
    while(childrenLeft>0){
      var se=schemaList[idx++];childrenLeft--;if(!se)throw new Error("Corrupt Parquet footer — the schema tree claims more fields than it lists.");
      var nm=new TextDecoder().decode(se[4]);
      var rep=se[3]!==undefined?Number(se[3]):0; /* 0 required,1 optional,2 repeated */
      var d2=defMax+(rep>0?1:0),r2=repMax+(rep===2?1:0);
      var nchild=se[5]!==undefined?Number(se[5]):0;
      if(nchild>0){walk(nchild,path.concat(nm),d2,r2);}
      else leaves.push({name:nm,path:path.concat(nm),type:PQ_TYPES[Number(se[1])]||("TYPE_"+se[1]),typeLen:se[2]!==undefined?Number(se[2]):0,logical:pqLogicalName(se),defMax:d2,repMax:r2,se:se});
    }
  }
  if(schemaList.length){idx=1;walk(Number(schemaList[0][5]||0),[],0,0);}
  var rowGroups=(meta[4]||[]).map(function(rg){
    return {rows:Number(rg[3]||0n),bytes:Number(rg[2]||0n),cols:(rg[1]||[]).map(function(cc){
      var md=cc[3]||{};
      var stats=md[12]||{};
      return {path:(md[3]||[]).map(function(x){return new TextDecoder().decode(x);}).join("."),
        type:PQ_TYPES[Number(md[1])]||("TYPE_"+md[1]),codec:PQ_CODECS[Number(md[4])]||("CODEC_"+md[4]),
        encodings:(md[2]||[]).map(function(e){return PQ_ENCODINGS[Number(e)]||("ENC_"+e);}),
        values:Number(md[5]||0n),nulls:stats[3]!==undefined?Number(stats[3]):null,
        minBytes:stats[6]||stats[2]||null,maxBytes:stats[5]||stats[1]||null,
        dictOff:md[11]!==undefined?Number(md[11]):null,dataOff:Number(md[9]||0n),meta:md};
    })};
  });
  return {version:Number(meta[1]||0),rows:Number(meta[3]||0n),createdBy:meta[6]?new TextDecoder().decode(meta[6]):"",leaves:leaves,rowGroups:rowGroups,schemaList:schemaList};
}
function pqPlainDecode(u8,count,leaf){
  var pos=0,out=[];
  var dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  for(var i=0;i<count;i++){
    var v=null;
    switch(leaf.type){
      case "BOOLEAN":{var byte=u8[Math.floor(pos/8)];v=((byte>>(pos%8))&1)===1;pos++;break;}
      case "INT32":v=dv.getInt32(pos,true);pos+=4;break;
      case "INT64":v=dv.getBigInt64(pos,true);pos+=8;break;
      case "INT96":{var nanos=dv.getBigInt64(pos,true);var julian=dv.getUint32(pos+8,true);pos+=12;v=new Date(Number((BigInt(julian)-2440588n)*86400000n+nanos/1000000n)).toISOString();break;}
      case "FLOAT":v=dv.getFloat32(pos,true);pos+=4;break;
      case "DOUBLE":v=dv.getFloat64(pos,true);pos+=8;break;
      case "BYTE_ARRAY":{var len=dv.getUint32(pos,true);pos+=4;v=u8.slice(pos,pos+len);pos+=len;break;}
      case "FIXED_LEN_BYTE_ARRAY":v=u8.slice(pos,pos+leaf.typeLen);pos+=leaf.typeLen;break;
      default:throw new Error("PLAIN decode not supported for "+leaf.type);
    }
    out.push(v);
  }
  return {values:out,nextPos:pos};
}
function pqFormatVal(v,leaf){
  if(v===null||v===undefined)return null;
  if(v instanceof Uint8Array){
    var logical=leaf.logical||"";
    if(/^(STRING|UTF8|ENUM|JSON)/.test(logical))return new TextDecoder().decode(v);
    if(/^DECIMAL\((\d+),(\d+)\)/.test(logical)){
      var m=/^DECIMAL\((\d+),(\d+)\)/.exec(logical);var scale=+m[2];
      var n=0n;for(var i=0;i<v.length;i++)n=(n<<8n)|BigInt(v[i]);
      if(v.length&&v[0]&0x80)n=n-(1n<<BigInt(v.length*8));
      var s=n.toString();var neg=s.charAt(0)==="-";if(neg)s=s.slice(1);
      while(s.length<=scale)s="0"+s;
      return (neg?"-":"")+s.slice(0,s.length-scale)+"."+s.slice(s.length-scale);
    }
    return "0x"+Array.prototype.map.call(v.slice(0,16),function(b){return ("0"+b.toString(16)).slice(-2);}).join("")+(v.length>16?"…":"");
  }
  if(typeof v==="bigint"){
    var lg=leaf.logical||"";
    if(/^DECIMAL\((\d+),(\d+)\)/.test(lg)){var m2=/^DECIMAL\((\d+),(\d+)\)/.exec(lg);var sc=+m2[2];var s2=v.toString();var ng=s2.charAt(0)==="-";if(ng)s2=s2.slice(1);while(s2.length<=sc)s2="0"+s2;return (ng?"-":"")+s2.slice(0,s2.length-sc)+"."+s2.slice(s2.length-sc);}
    if(/^TIMESTAMP/.test(lg)){var ms=lg.indexOf("(ms)")>0?Number(v):lg.indexOf("(µs)")>0?Number(v)/1000:Number(v)/1000000;return new Date(ms).toISOString();}
    return v.toString();
  }
  if(typeof v==="number"){
    var l3=leaf.logical||"";
    if(l3==="DATE")return new Date(v*86400000).toISOString().slice(0,10);
    if(/^TIMESTAMP/.test(l3)){var ms3=l3.indexOf("(ms)")>0?v:l3.indexOf("(µs)")>0?v/1000:v/1000000;return new Date(ms3).toISOString();}
    if(/^DECIMAL/.test(l3)){var m3=/\((\d+),(\d+)\)/.exec(l3);if(m3)return (v/Math.pow(10,+m3[2])).toFixed(+m3[2]);}
    return v;
  }
  return v;
}
function pqDecompressPage(bytes,codec){
  if(codec==="UNCOMPRESSED")return Promise.resolve(bytes);
  if(codec==="SNAPPY")return Promise.resolve(snappyDecompress(bytes));
  if(codec==="GZIP"&&typeof DecompressionStream!=="undefined"){
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer().then(function(ab){return new Uint8Array(ab);});
  }
  return Promise.reject(new Error("preview is not available for "+codec+" pages in this build — schema, statistics and DDL below are complete"));
}
function pqPreview(u8,meta,maxRows){
  var rg=meta.rowGroups[0];
  var colNames=meta.leaves.map(function(l){return l.path.join(".");});
  if(!rg)return Promise.resolve({cols:colNames,rows:[],note:"The file has no row groups."});
  var flatLeaves=meta.leaves;
  for(var li=0;li<flatLeaves.length;li++)if(flatLeaves[li].repMax>0)return Promise.resolve({cols:colNames,rows:[],note:"Preview covers flat schemas; this file has REPEATED fields ("+flatLeaves[li].path.join(".")+"), so the schema, statistics and DDL are shown without row data."});
  var colData=flatLeaves.map(function(){return [];});
  var jobs=flatLeaves.map(function(leaf,ci){
    var cc=null;
    rg.cols.forEach(function(c){if(c.path===leaf.path.join("."))cc=c;});
    if(!cc)return Promise.resolve();
    var want=Math.min(cc.values,maxRows+64);
    var offset=cc.dictOff!==null?cc.dictOff:cc.dataOff;
    var dict=null,vals=[];
    function pushDecoded(defLevels,decoded,nv){
      var di=0;
      for(var vi=0;vi<nv&&vals.length<want;vi++){
        if(defLevels[vi]===leaf.defMax)vals.push(decoded[di++]);
        else vals.push(null);
      }
    }
    function decodeValues(enc,bodySlice,defined){
      if(enc===0)return pqPlainDecode(bodySlice,defined,leaf).values;
      if(enc===2||enc===8){
        if(!dict)throw new Error("dictionary-encoded page without a dictionary page");
        var idx=rleDecode(bodySlice.slice(1),defined,bodySlice[0]);
        return idx.map(function(i){return dict[i];});
      }
      throw new Error("preview does not support the "+(PQ_ENCODINGS[enc]||("encoding "+enc))+" encoding yet — schema and statistics are complete");
    }
    function readPages(){
      if(vals.length>=want||offset>=u8.length)return Promise.resolve();
      var r=thriftReader(u8.slice(offset));
      var hdr=r.readStruct();
      var hdrLen=r.pos();
      var pageType=Number(hdr[1]||0);
      var compSize=Number(hdr[3]||0);
      var raw=u8.slice(offset+hdrLen,offset+hdrLen+compSize);
      offset+=hdrLen+compSize;
      if(pageType===2){ /* dictionary page */
        var dh=hdr[7]||{};var dn=Number(dh[1]||0);
        return pqDecompressPage(raw,cc.codec).then(function(body){
          dict=pqPlainDecode(body,dn,leaf).values;
          return readPages();
        });
      }
      if(pageType===3){ /* data page v2: levels raw, values compressed separately */
        var vh=hdr[8]||{};var nv2=Number(vh[1]||0);var enc2=Number(vh[4]||0);
        var defLen=Number(vh[5]||0),repLen=Number(vh[6]||0);
        if(repLen>0)throw new Error("data page v2 with repetition levels (nested data) is outside the preview's scope");
        var bw2=leaf.defMax===0?0:Math.ceil(Math.log2(leaf.defMax+1));
        var defLevels2=leaf.defMax>0?rleDecode(raw.slice(repLen,repLen+defLen),nv2,bw2):new Array(nv2).fill(0);
        var defined2=defLevels2.filter(function(d){return d===leaf.defMax;}).length;
        var valsRaw=raw.slice(repLen+defLen);
        var valsP=(vh[7]===false||vh[7]===0)?Promise.resolve(valsRaw):pqDecompressPage(valsRaw,cc.codec);
        return valsP.then(function(valsBody){
          pushDecoded(defLevels2,decodeValues(enc2,valsBody,defined2),nv2);
          return readPages();
        });
      }
      if(pageType===0){ /* data page v1 */
        return pqDecompressPage(raw,cc.codec).then(function(body){
          var dhdr=hdr[5]||{};var nv=Number(dhdr[1]||0);var enc=Number(dhdr[2]||0);
          var p=0,defLevels=null;
          if(leaf.defMax>0){
            var dlen=new DataView(body.buffer,body.byteOffset,4).getUint32(0,true);
            var bw=leaf.defMax===0?0:Math.ceil(Math.log2(leaf.defMax+1));
            defLevels=rleDecode(body.slice(4,4+dlen),nv,bw);
            p=4+dlen;
          }else defLevels=new Array(nv).fill(leaf.defMax);
          var defined=defLevels.filter(function(d){return d===leaf.defMax;}).length;
          pushDecoded(defLevels,decodeValues(enc,body.slice(p),defined),nv);
          return readPages();
        });
      }
      return readPages(); /* index pages etc. — skip */
    }
    return readPages().then(function(){
      colData[ci]=vals.slice(0,maxRows).map(function(v){return pqFormatVal(v,leaf);});
    });
  });
  return Promise.all(jobs).then(function(){
    var nRows=colData.length?colData[0].length:0;
    var rows=[];
    for(var r2=0;r2<nRows;r2++){var row=[];for(var c2=0;c2<colData.length;c2++)row.push(colData[c2][r2]===undefined?null:colData[c2][r2]);rows.push(row);}
    return {cols:colNames,rows:rows,note:null};
  }).catch(function(e){
    return {cols:colNames,rows:[],note:"Row preview unavailable: "+(e&&e.message?e.message:e)+" — schema, statistics and DDL are still complete."};
  });
}


/* ---- Avro (OCF container + .avsc schemas) ---- */
function avroReader(u8){
  var pos=0;
  function long(){
    var result=0n,shift=0n;
    while(true){var b=u8[pos++];result|=(BigInt(b&0x7f))<<shift;if(!(b&0x80))break;shift+=7n;}
    return (result>>1n)^(-(result&1n));
  }
  return {
    long:long,
    int:function(){return Number(long());},
    bytes:function(){var n=Number(long());var out=u8.slice(pos,pos+n);pos+=n;return out;},
    str:function(){var b=this.bytes();return new TextDecoder().decode(b);},
    bool:function(){return u8[pos++]!==0;},
    float:function(){var dv=new DataView(u8.buffer,u8.byteOffset+pos,4);pos+=4;return dv.getFloat32(0,true);},
    double:function(){var dv=new DataView(u8.buffer,u8.byteOffset+pos,8);pos+=8;return dv.getFloat64(0,true);},
    fixed:function(n){var out=u8.slice(pos,pos+n);pos+=n;return out;},
    pos:function(){return pos;},remaining:function(){return u8.length-pos;}
  };
}
function avroBuildRegistry(schema,names){
  names=names||{};
  if(!schema||typeof schema!=="object")return names;
  if(Array.isArray(schema)){schema.forEach(function(s){avroBuildRegistry(s,names);});return names;}
  var t=schema.type;
  if(typeof t==="object"){avroBuildRegistry(t,names);return names;}
  if(t==="record"||t==="enum"||t==="fixed"){
    var full=(schema.namespace?schema.namespace+".":"")+schema.name;
    names[full]=schema;names[schema.name]=schema;
    if(t==="record")(schema.fields||[]).forEach(function(f){avroBuildRegistry(f.type,names);});
  }
  if(t==="array")avroBuildRegistry(schema.items,names);
  if(t==="map")avroBuildRegistry(schema.values,names);
  return names;
}
function avroDecode(r,schema,names){
  if(typeof schema==="string"){
    switch(schema){
      case "null":return null;
      case "boolean":return r.bool();
      case "int":return r.int();
      case "long":{var v=r.long();return (v<=9007199254740991n&&v>=-9007199254740991n)?Number(v):v.toString();}
      case "float":return r.float();
      case "double":return r.double();
      case "bytes":{var b=r.bytes();return "0x"+Array.prototype.map.call(b.slice(0,24),function(x){return ("0"+x.toString(16)).slice(-2);}).join("")+(b.length>24?"…":"");}
      case "string":return r.str();
      default:
        if(names[schema])return avroDecode(r,names[schema],names);
        throw new Error("Unknown Avro type: "+schema);
    }
  }
  if(Array.isArray(schema)){var ix=r.int();return avroDecode(r,schema[ix],names);}
  var t=schema.type;
  if(typeof t==="object"||Array.isArray(t))return avroDecode(r,t,names);
  switch(t){
    case "record":{var o={};(schema.fields||[]).forEach(function(f){o[f.name]=avroDecode(r,f.type,names);});return o;}
    case "enum":{var i=r.int();return schema.symbols[i];}
    case "fixed":{var b2=r.fixed(schema.size);return "0x"+Array.prototype.map.call(b2.slice(0,24),function(x){return ("0"+x.toString(16)).slice(-2);}).join("");}
    case "array":{var out=[];while(true){var n=r.int();if(n===0)break;if(n<0){r.long();n=-n;}for(var i=0;i<n;i++)out.push(avroDecode(r,schema.items,names));}return out;}
    case "map":{var mo={};while(true){var n2=r.int();if(n2===0)break;if(n2<0){r.long();n2=-n2;}for(var j=0;j<n2;j++){var k=r.str();mo[k]=avroDecode(r,schema.values,names);}}return mo;}
    default:return avroDecode(r,String(t),names);
  }
}
function avroParseOCF(u8){
  var r=avroReader(u8);
  var magic=r.fixed(4);
  if(!(magic[0]===79&&magic[1]===98&&magic[2]===106&&magic[3]===1))throw new Error("Not an Avro Object Container File — the Obj\\x01 magic is missing. (A bare .avsc schema JSON is fine too: pick it and it is read as a schema.)");
  var meta={};
  while(true){
    var n=r.int();if(n===0)break;if(n<0){r.long();n=-n;}
    for(var i=0;i<n;i++){var k=r.str();meta[k]=r.bytes();}
  }
  var sync=r.fixed(16);
  if(!meta["avro.schema"])throw new Error("The OCF header carries no avro.schema — not a readable Avro file.");
  var schema=JSON.parse(new TextDecoder().decode(meta["avro.schema"]));
  var codec=meta["avro.codec"]?new TextDecoder().decode(meta["avro.codec"]):"null";
  return {schema:schema,codec:codec,sync:sync,reader:r};
}
function avroPreview(ocf,maxRows){
  var names=avroBuildRegistry(ocf.schema);
  var records=[];
  var r=ocf.reader;
  function decodeBlock(data,count){
    var br=avroReader(data);
    for(var i=0;i<count&&records.length<maxRows;i++)records.push(avroDecode(br,ocf.schema,names));
  }
  function next(){
    if(records.length>=maxRows||r.remaining()<=16)return Promise.resolve(records);
    var count=r.int();if(count<=0)return Promise.resolve(records);
    var size=Number(r.long());
    var raw=r.fixed(size);
    r.fixed(16); /* every block is followed by the 16-byte sync marker */
    if(ocf.codec==="null"){decodeBlock(raw,count);return next();}
    if(ocf.codec==="snappy"){if(raw.length<4)throw new Error("Truncated Avro snappy block.");decodeBlock(snappyDecompress(raw.slice(0,raw.length-4)),count);return next();} /* Avro appends a 4-byte CRC32 after the snappy stream */
    if(ocf.codec==="deflate"&&typeof DecompressionStream!=="undefined"){
      return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer().then(function(ab){decodeBlock(new Uint8Array(ab),count);return next();});
    }
    throw new Error("codec "+ocf.codec+" is not supported for preview");
  }
  return next();
}
function avroSchemaFields(schema){
  var fields=[];
  function primName(t){
    if(typeof t==="string")return t;
    if(Array.isArray(t)){var nonNull=t.filter(function(x){return x!=="null";});return primName(nonNull[0]||"null")+(t.indexOf("null")>=0?"?":"");}
    if(t&&typeof t==="object"){
      if(t.type==="array")return "array<"+primName(t.items)+">";
      if(t.type==="map")return "map<"+primName(t.values)+">";
      if(t.type==="record")return "record "+(t.name||"");
      if(t.type==="enum")return "enum";
      if(t.type==="fixed")return "fixed("+t.size+")";
      return primName(t.type);
    }
    return String(t);
  }
  if(schema&&schema.type==="record"){
    (schema.fields||[]).forEach(function(f){fields.push({name:f.name,type:primName(f.type),nullable:Array.isArray(f.type)&&f.type.indexOf("null")>=0});});
  }
  return fields;
}
/* ---- Arrow IPC (Feather V2) schema + batch preview ---- */
function fbReader(buf){
  var dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);
  function u8(p){return dv.getUint8(p);}
  function i16(p){return dv.getInt16(p,true);}
  function i32(p){return dv.getInt32(p,true);}
  function u32(p){return dv.getUint32(p,true);}
  function i64(p){return dv.getBigInt64(p,true);}
  function tableField(tp,id){
    var vt=tp-i32(tp);
    var nfields=(u16(vt)-4)/2;
    if(id<0||id>=nfields)return 0;
    var off=u16(vt+4+id*2);
    return off===0?0:tp+off;
  }
  function u16(p){return dv.getUint16(p,true);}
  function vec(fieldPos){var vp=fieldPos+u32(fieldPos);var len=u32(vp);return {data:vp+4,len:len};}
  function str(p){var v=vec(p);return new TextDecoder().decode(buf.slice(v.data,v.data+v.len));}
  return {u8:u8,i16:i16,i32:i32,u32:u32,i64:i64,u16:u16,tableField:tableField,vec:vec,str:str,root:function(){return u32(0);},bytes:buf};
}
var ARROW_TYPE_NAMES={1:"Null",2:"Int",3:"FloatingPoint",4:"Binary",5:"Utf8",6:"Bool",7:"Decimal",8:"Date",9:"Time",10:"Timestamp",11:"Interval",12:"List",13:"Struct",14:"Union",15:"FixedSizeBinary",16:"FixedSizeList",17:"Map",18:"Duration",19:"LargeBinary",20:"LargeUtf8",21:"LargeList",22:"RunEndEncoded",23:"BinaryView",24:"Utf8View"};
function arrowFieldType(fb,fieldPos){
  var tt=fb.u8(fb.tableField(fieldPos,2));
  var tp=fb.tableField(fieldPos,3);
  var inner=tp?tp+fb.u32(tp):0;
  var label=ARROW_TYPE_NAMES[tt]||("type "+tt);
  var kind="string";
  if(tt===2){var bw=fb.i32(fb.tableField(inner,0));var signed=fb.u8(fb.tableField(inner,1))!==0;label="Int"+bw+(signed?"":" unsigned");kind=bw<=32?"int32":"int64";}
  else if(tt===3){var prec=fb.i16(fb.tableField(inner,0));label=prec===2?"Double":"Float";kind=prec===2?"double":"float";}
  else if(tt===6){kind="bool";label="Bool";}
  else if(tt===5||tt===20||tt===24){kind="string";label="Utf8";}
  else if(tt===4||tt===19||tt===23){kind="binary";label="Binary";}
  else if(tt===8){kind="date";label="Date("+(fb.i16(fb.tableField(inner,0))===1?"ms":"day")+")";}
  else if(tt===10){var unit=fb.i16(fb.tableField(inner,0));kind="timestamp";label="Timestamp("+(["s","ms","µs","ns"][unit]||unit)+")";}
  else if(tt===7){kind="decimal";label="Decimal";}
  else if(tt===13){kind="struct";label="Struct";}
  else if(tt===12||tt===21){kind="list";label="List";}
  var children=[];
  var chVec=fb.tableField(fieldPos,5);
  if(chVec){var v=fb.vec(chVec);for(var i=0;i<v.len;i++){var cp=v.data+i*4;cp=cp+fb.u32(cp);children.push(arrowParseField(fb,cp));}}
  return {label:label,kind:kind,typeId:tt,children:children};
}
function arrowParseField(fb,pos){
  var nameP=fb.tableField(pos,0);
  var name=nameP?fb.str(nameP):"";
  var nullable=fb.u8(fb.tableField(pos,1))!==0;
  var t=arrowFieldType(fb,pos);
  return {name:name,nullable:nullable,type:t.label,kind:t.kind,typeId:t.typeId,children:t.children,pos:pos};
}
function arrowParseFile(u8){
  var head=new TextDecoder().decode(u8.slice(0,6));
  if(head!=="ARROW1")throw new Error("Not a Feather / Arrow IPC file — the ARROW1 magic is missing.");
  var dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  var footerLen=dv.getInt32(u8.length-10,true);
  var footerStart=u8.length-10-footerLen;
  var fb=fbReader(u8.slice(footerStart,footerStart+footerLen));
  var root=fb.root();
  var schemaPos=fb.tableField(root,1);schemaPos=schemaPos+fb.u32(schemaPos);
  var fieldsVec=fb.tableField(schemaPos,1);
  var fields=[];
  if(fieldsVec){var v=fb.vec(fieldsVec);for(var i=0;i<v.len;i++){var p=v.data+i*4;p=p+fb.u32(p);fields.push(arrowParseField(fb,p));}}
  var blocks=[];
  var rbVec=fb.tableField(root,3);
  if(rbVec){var bv=fb.vec(rbVec);for(var j=0;j<bv.len;j++){var bp=bv.data+j*24;blocks.push({offset:Number(fb.i64(bp)),metaLen:fb.i32(bp+8),bodyLen:Number(fb.i64(bp+16))});}}
  return {fields:fields,blocks:blocks};
}
function arrowPreview(u8,parsed,maxRows){
  var blk=parsed.blocks[0];
  if(!blk)return Promise.resolve({cols:[],rows:[],note:"The file has a schema but no record batches."});
  var fb=fbReader(u8.slice(blk.offset,blk.offset+blk.metaLen+8));
  var cont=fb.u32(0);
  var metaLen=fb.i32(4);
  var msg=fb.root.call?0:0;
  var rootPos=fb.u32(8);
  var msgPos=8+rootPos;
  var headerType=fb.u8(fb.tableField(msgPos,1));
  var headerPos=fb.tableField(msgPos,2);headerPos=headerPos+fb.u32(headerPos);
  var nRows=Number(fb.i64(fb.tableField(headerPos,0)));
  var nodesVec=fb.tableField(headerPos,1);
  var nodes=[];
  if(nodesVec){var nv=fb.vec(nodesVec);for(var ni=0;ni<nv.len;ni++){var np=nv.data+ni*16;nodes.push({length:Number(fb.i64(np)),nullCount:Number(fb.i64(np+8))});}}
  var buffersVec=fb.tableField(headerPos,2);
  var buffers=[];
  if(buffersVec){var bv=fb.vec(buffersVec);for(var i=0;i<bv.len;i++){var bp=bv.data+i*16;buffers.push({offset:Number(fb.i64(bp)),length:Number(fb.i64(bp+8))});}}
  var bodyStart=blk.offset+8+metaLen;
  var compPos=fb.tableField(headerPos,3);
  if(compPos)return Promise.resolve({cols:parsed.fields.map(function(f){return f.name;}),rows:[],note:"This batch is compressed (LZ4/ZSTD) — the schema and DDL are complete, but row preview does not decompress Arrow batches in this build."});
  var bi=0;
  var cols=[],colVals=[];
  function nextBuffer(){return buffers[bi++];}
  function readBitmap(buf,n){
    var out=[];var base=bodyStart+buf.offset;
    for(var i=0;i<n;i++)out.push(((u8[base+(i>>3)]>>(i&7))&1)===1);
    return out;
  }
  parsed.fields.forEach(function(f,fi){
    cols.push(f.name);
    var valid=null;
    /* The validity bitmap is present only when the batch actually holds
       nulls for this field (FieldNode.null_count) — writers omit it at 0. */
    var nodeNulls=nodes[fi]?nodes[fi].nullCount:0;
    var vb=nextBuffer(); /* every field's layout starts with a validity slot (often zero-length) */
    if(vb&&vb.length>0&&nodeNulls>0)valid=readBitmap(vb,nRows);
    var n=Math.min(nRows,maxRows);
    var vals=[];
    if(f.kind==="bool"){
      var bb=nextBuffer();var bits=readBitmap(bb,nRows);
      for(var i2=0;i2<n;i2++)vals.push(valid&&!valid[i2]?null:bits[i2]);
    }else if(f.kind==="int32"||f.kind==="float"||f.kind==="double"||f.kind==="date"){
      var db=nextBuffer();var dvv=new DataView(u8.buffer,u8.byteOffset+bodyStart+db.offset,db.length);
      for(var i3=0;i3<n;i3++){
        if(valid&&!valid[i3]){vals.push(null);continue;}
        if(f.kind==="int32")vals.push(dvv.getInt32(i3*4,true));
        else if(f.kind==="float")vals.push(dvv.getFloat32(i3*4,true));
        else if(f.kind==="double")vals.push(dvv.getFloat64(i3*8,true));
        else vals.push(new Date(dvv.getInt32(i3*4,true)*86400000).toISOString().slice(0,10));
      }
    }else if(f.kind==="int64"||f.kind==="timestamp"){
      var db2=nextBuffer();var dv2=new DataView(u8.buffer,u8.byteOffset+bodyStart+db2.offset,db2.length);
      for(var i4=0;i4<n;i4++){
        if(valid&&!valid[i4]){vals.push(null);continue;}
        var v64=dv2.getBigInt64(i4*8,true);
        if(f.kind==="timestamp"){var unit=(f.type.match(/\(([^)]+)\)/)||[])[1];var ms=unit==="s"?Number(v64)*1000:unit==="ms"?Number(v64):unit==="µs"?Number(v64)/1000:Number(v64)/1000000;vals.push(new Date(ms).toISOString());}
        else vals.push(v64.toString());
      }
    }else if(f.kind==="string"){
      var ob=nextBuffer();var dbf=nextBuffer();
      var odv=new DataView(u8.buffer,u8.byteOffset+bodyStart+ob.offset,ob.length);
      for(var i5=0;i5<n;i5++){
        if(valid&&!valid[i5]){vals.push(null);continue;}
        var s0=odv.getInt32(i5*4,true),s1=odv.getInt32((i5+1)*4,true);
        vals.push(new TextDecoder().decode(u8.slice(bodyStart+dbf.offset+s0,bodyStart+dbf.offset+s1)));
      }
    }else{
      for(var i6=0;i6<n;i6++)vals.push("(preview does not decode "+f.type+" columns)");
      /* consume this field's remaining buffers conservatively: values buffer */
      if(buffers[bi])bi++;
    }
    colVals.push(vals);
  });
  var rows=[];
  var nOut=colVals.length?colVals[0].length:0;
  for(var r=0;r<nOut;r++){var row=[];for(var c=0;c<colVals.length;c++)row.push(colVals[c][r]===undefined?null:colVals[c][r]);rows.push(row);}
  return Promise.resolve({cols:cols,rows:rows,note:null,totalRows:nRows});
}
/* ---- DDL from a normalised column list ---- */
function p1FileDDL(cols,dialect,tableName){
  function mapType(kind){
    var k=kind;
    var m={
      postgres:{bool:"BOOLEAN",int32:"INTEGER",int64:"BIGINT",float:"REAL",double:"DOUBLE PRECISION",decimal:"NUMERIC",string:"TEXT",binary:"BYTEA",date:"DATE",timestamp:"TIMESTAMPTZ",json:"JSONB",other:"TEXT"},
      snowflake:{bool:"BOOLEAN",int32:"NUMBER(38,0)",int64:"NUMBER(38,0)",float:"FLOAT",double:"FLOAT",decimal:"NUMBER(38,2)",string:"VARCHAR",binary:"BINARY",date:"DATE",timestamp:"TIMESTAMP_NTZ",json:"VARIANT",other:"VARCHAR"},
      bigquery:{bool:"BOOL",int32:"INT64",int64:"INT64",float:"FLOAT64",double:"FLOAT64",decimal:"NUMERIC",string:"STRING",binary:"BYTES",date:"DATE",timestamp:"TIMESTAMP",json:"JSON",other:"STRING"},
      mysql:{bool:"BOOLEAN",int32:"INT",int64:"BIGINT",float:"FLOAT",double:"DOUBLE",decimal:"DECIMAL(38,2)",string:"TEXT",binary:"BLOB",date:"DATE",timestamp:"DATETIME",json:"JSON",other:"TEXT"},
      sqlserver:{bool:"BIT",int32:"INT",int64:"BIGINT",float:"REAL",double:"FLOAT",decimal:"DECIMAL(38,2)",string:"NVARCHAR(MAX)",binary:"VARBINARY(MAX)",date:"DATE",timestamp:"DATETIME2",json:"NVARCHAR(MAX)",other:"NVARCHAR(MAX)"},
      duckdb:{bool:"BOOLEAN",int32:"INTEGER",int64:"BIGINT",float:"FLOAT",double:"DOUBLE",decimal:"DECIMAL(38,2)",string:"VARCHAR",binary:"BLOB",date:"DATE",timestamp:"TIMESTAMP",json:"JSON",other:"VARCHAR"},
      sqlite:{bool:"INTEGER",int32:"INTEGER",int64:"INTEGER",float:"REAL",double:"REAL",decimal:"REAL",string:"TEXT",binary:"BLOB",date:"TEXT",timestamp:"TEXT",json:"TEXT",other:"TEXT"},
      spark:{bool:"BOOLEAN",int32:"INT",int64:"BIGINT",float:"FLOAT",double:"DOUBLE",decimal:"DECIMAL(38,2)",string:"STRING",binary:"BINARY",date:"DATE",timestamp:"TIMESTAMP",json:"STRING",other:"STRING"},
      redshift:{bool:"BOOLEAN",int32:"INTEGER",int64:"BIGINT",float:"REAL",double:"DOUBLE PRECISION",decimal:"NUMERIC",string:"VARCHAR(65535)",binary:"VARBYTE",date:"DATE",timestamp:"TIMESTAMP",json:"SUPER",other:"VARCHAR"},
      clickhouse:{bool:"Bool",int32:"Int32",int64:"Int64",float:"Float32",double:"Float64",decimal:"Decimal(38,2)",string:"String",binary:"String",date:"Date",timestamp:"DateTime64(3)",json:"String",other:"String"}
    }[dialect]||{};
    return m[k]||m.other||"TEXT";
  }
  var q=dialect==="mysql"?"`":'"';
  var lines=cols.map(function(c){return "  "+q+c.name+q+" "+mapType(c.kind)+(c.nullable===false&&dialect!=="clickhouse"?" NOT NULL":"");});
  return "CREATE TABLE "+q+tableName+q+" (\n"+lines.join(",\n")+"\n)"+(dialect==="mysql"?";":";");
}
function p1KindFromParquet(leaf){
  var lg=leaf.logical||"";
  if(/^DECIMAL/.test(lg))return "decimal";
  if(lg==="DATE")return "date";
  if(/^TIMESTAMP/.test(lg))return "timestamp";
  if(/^(STRING|UTF8|ENUM|JSON)/.test(lg))return lg==="JSON"?"json":"string";
  switch(leaf.type){
    case "BOOLEAN":return "bool";
    case "INT32":return "int32";
    case "INT64":return "int64";
    case "FLOAT":return "float";
    case "DOUBLE":return "double";
    case "INT96":return "timestamp";
    default:return "binary";
  }
}
function p1KindFromAvro(t){
  var s=String(t).replace(/\?$/,"");
  if(/^(string|enum)/.test(s))return "string";
  if(s==="boolean")return "bool";
  if(s==="int")return "int32";
  if(s==="long")return "int64";
  if(s==="float")return "float";
  if(s==="double")return "double";
  if(/bytes|fixed/.test(s))return "binary";
  return "other";
}

TOOLS.push(
__lt("data-and-formats/parquet-viewer",{id:"parquet-viewer",cat:"Data & Formats",name:"Parquet / Avro / Feather Viewer & Profiler",desc:"Open a .parquet, .avro or .feather file — or an .avsc Avro schema — and actually see inside it: the schema, per-column profile (nulls, distinct values, min/max), a preview of the real rows, and CREATE TABLE DDL for ten targets (Postgres, Snowflake, BigQuery, MySQL, SQL Server, DuckDB, SQLite, Spark, Redshift, ClickHouse). The readers are written in-house from the public format specs — Parquet footer + data pages (PLAIN and dictionary encodings; UNCOMPRESSED, SNAPPY and GZIP pages), Avro OCF (null, deflate and snappy codecs), Arrow IPC — and the file never leaves your device. Nested Parquet schemas and compressed Arrow batches show their complete schema and statistics even where row preview steps back, and the tool says so."},["noInput","widget","extras"])
);
function pvTableHTML(cols,rows){
  if(!rows.length)return "";
  var h='<table style="border-collapse:collapse;font-size:.82rem;min-width:100%"><thead><tr>'+cols.map(function(c){return '<th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:left;background:var(--cream-2,#f7e8cd)">'+esc(c)+'</th>';}).join("")+'</tr></thead><tbody>';
  rows.forEach(function(r){
    h+='<tr>'+r.map(function(v){return '<td style="border:1.5px solid var(--ink);padding:5px 8px;white-space:nowrap">'+(v===null||v===undefined?'<span style="color:var(--ink-2)">NULL</span>':esc(typeof v==="object"?JSON.stringify(v):String(v)))+'</td>';}).join("")+'</tr>';
  });
  return h+'</tbody></table>';
}
function initParquetView(){
  var d={cols:null,preview:null,tableName:"my_table"};WIDGET.data.pv=d;
  function msg(t,ok){var m=$("pvMsg");m.textContent=t;m.className="msg "+(ok?"ok":"err");}
  function renderDDL(){
    if(!d.cols)return;
    $("pvOut").value=p1FileDDL(d.cols,($("pvDialect")&&$("pvDialect").value)||"postgres",d.tableName);
  }
  function renderProfile(){
    if(!d.cols)return;
    var h='<label class="f">Schema &amp; profile</label><table style="border-collapse:collapse;font-size:.84rem;min-width:100%"><thead><tr><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:left">Column</th><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:left">Type</th><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:left">Nulls</th><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:left">Distinct</th><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:left">Min</th><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:left">Max</th></tr></thead><tbody>';
    d.cols.forEach(function(c){
      h+='<tr><td style="border:1.5px solid var(--ink);padding:5px 8px"><b>'+esc(c.name)+'</b>'+(c.nullable===false?' <span style="color:var(--ink-2)">(required)</span>':'')+'</td><td style="border:1.5px solid var(--ink);padding:5px 8px">'+esc(c.typeLabel)+'</td><td style="border:1.5px solid var(--ink);padding:5px 8px">'+(c.nulls===null||c.nulls===undefined?"—":c.nulls)+'</td><td style="border:1.5px solid var(--ink);padding:5px 8px">'+(c.distinct===null||c.distinct===undefined?"—":c.distinct)+'</td><td style="border:1.5px solid var(--ink);padding:5px 8px">'+(c.min===null||c.min===undefined?"—":esc(String(c.min)))+'</td><td style="border:1.5px solid var(--ink);padding:5px 8px">'+(c.max===null||c.max===undefined?"—":esc(String(c.max)))+'</td></tr>';
    });
    $("pvProfile").innerHTML=h+'</tbody></table>';
  }
  function profileFromPreview(cols,preview){
    if(!preview||!preview.rows.length)return;
    cols.forEach(function(c,ci){
      var nulls=0,distinct={},min=null,max=null;
      preview.rows.forEach(function(r){
        var v=r[ci];
        if(v===null||v===undefined){nulls++;return;}
        distinct[typeof v==="object"?JSON.stringify(v):String(v)]=1;
        if(typeof v==="number"){if(min===null||v<min)min=v;if(max===null||v>max)max=v;}
        else{var sv=String(v);if(min===null||sv<min)min=sv;if(max===null||sv>max)max=sv;}
      });
      if(c.nulls===null||c.nulls===undefined)c.nulls=nulls+" (of "+preview.rows.length+" previewed)";
      c.distinct=Object.keys(distinct).length+(preview.rows.length>=100?" (in preview)":"");
      if(c.min===undefined){c.min=min;c.max=max;}
    });
  }
  function showPreview(preview,totalRows){
    if(!preview)return;
    var h="";
    if(preview.note)h+='<p class="msg">'+esc(preview.note)+'</p>';
    if(preview.rows.length)h+='<label class="f">Preview — first '+preview.rows.length+(totalRows?' of '+totalRows:"")+' rows</label>'+pvTableHTML(preview.cols,preview.rows);
    $("pvPreview").innerHTML=h;
  }
  function finishLoad(summaryHTML){
    $("pvSummary").hidden=false;
    $("pvSummary").innerHTML=summaryHTML;
    renderProfile();renderDDL();
  }
  function handleParquet(u8,name){
    var meta=pqParse(u8);
    var cols=meta.leaves.map(function(leaf){
      var nulls=0,minB=null,maxB=null,hasStats=false;
      meta.rowGroups.forEach(function(rg){
        rg.cols.forEach(function(c){
          if(c.path!==leaf.path.join("."))return;
          if(c.nulls!==null){nulls+=c.nulls;hasStats=true;}
          if(c.minBytes&&minB===null)minB=c.minBytes;
          if(c.maxBytes&&maxB===null)maxB=c.maxBytes;
        });
      });
      function statVal(b){if(!b)return undefined;try{return pqFormatVal(pqPlainDecode(b,1,leaf).values[0],leaf);}catch(e){return undefined;}}
      return {name:leaf.path.join("."),kind:p1KindFromParquet(leaf),typeLabel:(leaf.logical||leaf.type)+(leaf.repMax>0?" (repeated)":""),nullable:Number(leaf.se[3]||0)!==0,nulls:hasStats?nulls:null,distinct:null,min:statVal(minB),max:statVal(maxB)};
    });
    d.cols=cols;d.tableName=name;
    return pqPreview(u8,meta,100).then(function(pv){
      d.preview=pv;profileFromPreview(cols,pv);
      finishLoad("<b>Apache Parquet</b> · "+meta.rows.toLocaleString()+" rows · "+meta.rowGroups.length+" row group(s) · "+cols.length+" columns · written by "+esc(meta.createdBy||"unknown")+"<br>Codecs: "+meta.rowGroups.map(function(rg){return rg.cols.map(function(c){return c.codec;}).filter(function(v,i,a){return a.indexOf(v)===i;}).join("/");}).join(", "));
      showPreview(pv,meta.rows);
      msg("Parquet file read — schema, footer statistics and preview are below.",true);
    });
  }
  function handleAvro(u8,name){
    var text=new TextDecoder().decode(u8.slice(0,Math.min(u8.length,200000)));
    if(u8[0]===123){ /* JSON — treat as .avsc schema */
      var schema;try{schema=JSON.parse(new TextDecoder().decode(u8));}catch(e){throw new Error("That file starts like JSON but does not parse — for Avro, pick a binary .avro file or a valid .avsc schema.");}
      var fields=avroSchemaFields(schema);
      if(!fields.length)throw new Error("No record fields found — an .avsc must be a record schema (or contain one at the top level).");
      d.cols=fields.map(function(f){return {name:f.name,kind:p1KindFromAvro(f.type),typeLabel:f.type,nullable:f.nullable,nulls:null,distinct:null};});
      d.preview=null;d.tableName=name;
      finishLoad("<b>Avro schema (.avsc)</b> · record <b>"+esc(schema.name||"")+"</b> · "+fields.length+" fields · no data rows in a schema file — the DDL below is the deliverable.");
      $("pvPreview").innerHTML="";
      msg("Avro schema read — fields and DDL below.",true);
      return Promise.resolve();
    }
    var ocf=avroParseOCF(u8);
    var fields=avroSchemaFields(ocf.schema);
    d.cols=fields.map(function(f){return {name:f.name,kind:p1KindFromAvro(f.type),typeLabel:f.type,nullable:f.nullable,nulls:null,distinct:null};});
    d.tableName=name;
    return avroPreview(ocf,100).then(function(recs){
      var cols=fields.map(function(f){return f.name;});
      var rows=recs.map(function(r){return cols.map(function(c){var v=r[c];return v===undefined?null:v;});});
      var pv={cols:cols,rows:rows,note:null};
      d.preview=pv;profileFromPreview(d.cols,pv);
      finishLoad("<b>Apache Avro (OCF)</b> · codec <b>"+esc(ocf.codec)+"</b> · record <b>"+esc(ocf.schema.name||"")+"</b> · "+fields.length+" fields · "+recs.length+" record(s) previewed");
      showPreview(pv,null);
      msg("Avro file read — records decoded locally.",true);
    }).catch(function(e){
      finishLoad("<b>Apache Avro (OCF)</b> · codec <b>"+esc(ocf.codec)+"</b> · "+fields.length+" fields · preview failed: "+esc(e.message||String(e)));
      msg("Schema read, but the records could not be decoded: "+(e.message||e),false);
    });
  }
  function handleFeather(u8,name){
    var parsed=arrowParseFile(u8);
    function flat(fields,prefix,out){
      fields.forEach(function(f){
        if(f.children&&f.children.length&&f.kind==="struct"){flat(f.children,prefix+f.name+".",out);}
        else out.push({name:prefix+f.name,kind:f.kind==="int32"||f.kind==="int64"||f.kind==="float"||f.kind==="double"||f.kind==="bool"||f.kind==="date"||f.kind==="timestamp"||f.kind==="decimal"||f.kind==="string"?f.kind:"other",typeLabel:f.type,nullable:f.nullable,nulls:null,distinct:null});
      });
      return out;
    }
    d.cols=flat(parsed.fields,"",[]);
    d.tableName=name;
    return arrowPreview(u8,parsed,100).then(function(pv){
      d.preview=pv;profileFromPreview(d.cols,pv);
      finishLoad("<b>Apache Arrow / Feather</b> · "+parsed.fields.length+" top-level fields · "+parsed.blocks.length+" record batch(es)"+(pv.totalRows!==undefined?" · "+pv.totalRows+" rows in the first batch":""));
      showPreview(pv,pv.totalRows);
      msg("Feather file read — schema and preview below.",true);
    });
  }
  $("pvFile").addEventListener("change",function(){
    var f=$("pvFile").files&&$("pvFile").files[0];
    if(!f)return;
    var tname=f.name.replace(/\.(parquet|avro|avsc|feather|arrow)$/i,"").replace(/\W+/g,"_").toLowerCase()||"my_table";
    msg("Reading "+f.name+" ("+(f.size/1024).toFixed(1)+" KB)…",true);
    f.arrayBuffer().then(function(ab){
      var u8=new Uint8Array(ab);
      var magic4=new TextDecoder().decode(u8.slice(0,4));
      var magic6=new TextDecoder().decode(u8.slice(0,6));
      var p;
      try{
        if(magic4==="PAR1")p=handleParquet(u8,tname);
        else if(magic6==="ARROW1")p=handleFeather(u8,tname);
        else p=handleAvro(u8,tname);
      }catch(e){msg(e.message||String(e),false);return;}
      if(p&&p.catch)p.catch(function(e){msg(e.message||String(e),false);});
    }).catch(function(e){msg("The file could not be read: "+(e.message||e),false);});
  });
  $("pvDialect").addEventListener("change",renderDDL);
  $("pvCsvBtn").addEventListener("click",function(){
    if(!d.preview||!d.preview.rows.length){msg("Open a file with a row preview first.",false);return;}
    var lines=[d.preview.cols.map(csvEscape).join(",")];
    d.preview.rows.forEach(function(r){lines.push(r.map(function(v){return v===null||v===undefined?"":csvEscape(typeof v==="object"?JSON.stringify(v):v);}).join(","));});
    dlBlob(new Blob([lines.join("\n")],{type:"text/csv"}),d.tableName+"-preview.csv");
  });
}
TOOLS.push(
__lt("sql-and-databases/sql-playground",{id:"sql-playground",cat:"SQL & Databases",name:"SQL Playground on Your Files",desc:"Drop CSV or JSON files in, get real tables, and run real SQL over them — joins, window functions, aggregations — with the results as a table you can download. The engine is SQLite compiled to WebAssembly (sql.js, MIT; the engine ships inside the hub, ~660 KB, and loads on first use). Why not DuckDB-WASM, which the plan named? It ships as an ES-module-plus-worker bundle that this hub's classic-script page cannot load; SQLite is the honest equivalent that runs today — mind the dialect differences (no QUALIFY, date functions differ) and the tool says so rather than pretending otherwise."},["noInput","widget","extras"])
);
function initSqlPlay(){
  var d={db:null,ready:null,lastResult:null};WIDGET.data.sqlp=d;
  function msg(t,ok){var m=$("sqlpMsg");m.textContent=t;m.className="msg "+(ok?"ok":"err");}
  function ensure(){
    if(d.ready)return d.ready;
    msg("Loading the SQLite engine (~660 KB, shipped inside the hub)…",true);
    d.ready=fmtLoadScript("js:sqljs","/assets/vendor/engines/sqljs-glue.js"+(window.__SPV?"?v="+window.__SPV:"")).then(function(){
      if(typeof initSqlJs==="undefined")throw new Error("The sql.js engine script loaded but did not initialise — reload the page.");
      var fetchWasm=function(u){return fetch(u).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.arrayBuffer();});};
      return fetchWasm("assets/sql-wasm.wasm").catch(function(){
        return fetchWasm("https://cdn.jsdelivr.net/npm/sql.js@1.8.0/dist/sql-wasm.wasm");
      }).then(function(buf){return initSqlJs({wasmBinary:buf});});
    }).then(function(SQL){
      d.db=new SQL.Database();
      loadCSV("orders","order_id,customer,total,quantity,placed_on\n1024,Asha,249.50,2,2026-12-01\n1025,Ravi,80.00,1,2026-12-02\n1026,Asha,120.25,3,2026-12-02\n1027,Meera,999.99,1,2026-12-03\n1028,Kiran,60.00,4,2026-12-03");
      msg("Engine ready. Tables: orders (sample). Load your own files above, then run any SQL.",true);
      return d.db;
    }).catch(function(e){d.ready=null;throw e;});
    return d.ready;
  }
  function inferColType(vals){
    var allInt=true,allNum=true,seen=false;
    vals.forEach(function(v){
      if(v===""||v===null||v===undefined)return;seen=true;
      if(!/^-?\d+$/.test(String(v)))allInt=false;
      if(isNaN(Number(v)))allNum=false;
    });
    if(!seen)return "TEXT";
    return allInt?"INTEGER":allNum?"REAL":"TEXT";
  }
  function createTable(name,cols,rows){
    var db=d.db;
    var qname='"'+name.replace(/"/g,'""')+'"';
    db.run("DROP TABLE IF EXISTS "+qname);
    var defs=cols.map(function(c,i){
      var vals=rows.map(function(r){return r[i];});
      return '"'+c.replace(/"/g,'""')+'" '+inferColType(vals);
    });
    db.run("CREATE TABLE "+qname+" ("+defs.join(", ")+")");
    var stmt=db.prepare("INSERT INTO "+qname+" VALUES ("+cols.map(function(){return "?";}).join(",")+")");
    rows.forEach(function(r){
      stmt.run(r.map(function(v,i){
        var t=defs[i];
        if(v===""||v===null||v===undefined)return null;
        if(/INTEGER/.test(t))return parseInt(v,10);
        if(/REAL/.test(t))return Number(v);
        return String(v);
      }));
    });
    stmt.free();
    refreshTables();
  }
  function loadCSV(name,text){
    var rows=parseCSV(text);
    if(rows.length<2)throw new Error("CSV needs a header row plus at least one data row.");
    createTable(name,rows[0],rows.slice(1));
  }
  function loadJSON(name,text){
    var data=JSON.parse(text);
    if(!Array.isArray(data))data=[data];
    if(!data.length)throw new Error("That JSON array is empty.");
    var keys=[];
    data.forEach(function(r){if(r&&typeof r==="object")Object.keys(r).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k);});});
    var rows=data.map(function(r){return keys.map(function(k){var v=r?r[k]:null;return v&&typeof v==="object"?JSON.stringify(v):v;});});
    createTable(name,keys,rows);
  }
  function refreshTables(){
    if(!d.db)return;
    var res=d.db.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
    var names=res.length?res[0].values.map(function(r){return r[0];}):[];
    $("sqlpTables").textContent=names.length?"Tables: "+names.join(", "):"";
  }
  function loadText(name,text,fileName){
    return ensure().then(function(){
      if(/\.json$/i.test(fileName||"")||/^\s*[\[{]/.test(text))loadJSON(name,text);
      else loadCSV(name,text);
      msg("Loaded "+name+" — run a query against it.",true);
    }).catch(function(e){msg(e.message||String(e),false);});
  }
  $("sqlpFile").addEventListener("change",function(){
    var files=Array.prototype.slice.call($("sqlpFile").files||[]);
    files.forEach(function(f){
      var tname=f.name.replace(/\.(csv|json)$/i,"").replace(/\W+/g,"_").toLowerCase()||"data";
      f.text().then(function(tx){loadText(tname,tx,f.name);});
    });
  });
  $("sqlpLoadPaste").addEventListener("click",function(){
    var name=($("sqlpTableName").value||"pasted_data").replace(/\W+/g,"_").toLowerCase();
    var text=$("sqlpPaste").value;
    if(!text.trim()){msg("Paste some CSV or JSON first.",false);return;}
    loadText(name,text,"");
  });
  $("sqlpRun").addEventListener("click",function(){
    ensure().then(function(){
      var sql=$("sqlpSql").value;
      var res;
      try{res=d.db.exec(sql);}
      catch(e){msg("SQLite: "+(e.message||e),false);return;}
      if(!res.length){$("sqlpResult").innerHTML="";d.lastResult=null;msg("Statement ran — no result set (DDL/DML). Tables refreshed.",true);refreshTables();return;}
      var last=res[res.length-1];
      d.lastResult=last;
      var shown=last.values.slice(0,500);
      $("sqlpResult").innerHTML='<label class="f">Result — '+last.values.length+' row(s)'+(last.values.length>500?" (first 500 shown)":"")+'</label>'+pvTableHTML(last.columns,shown);
      msg("Query ran. "+last.values.length+" row(s).",true);
    }).catch(function(e){msg(e.message||String(e),false);});
  });
  $("sqlpCsvBtn").addEventListener("click",function(){
    if(!d.lastResult){msg("Run a query first.",false);return;}
    var lines=[d.lastResult.columns.map(csvEscape).join(",")];
    d.lastResult.values.forEach(function(r){lines.push(r.map(function(v){return v===null||v===undefined?"":csvEscape(v);}).join(","));});
    dlBlob(new Blob([lines.join("\n")],{type:"text/csv"}),"query-result.csv");
  });
}

TOOLS.push(
__lt("developer/python-playground",{id:"python-playground",cat:"Developer",name:"Python Playground (Pyodide)",desc:"A real CPython interpreter in your tab — Pyodide (CPython compiled to WebAssembly, MPL-2.0) — with the standard library, a captured console, an AST view of your code (the same ast.dump a Ruff-style tool starts from), and optional micropip installs of pure-Python packages from PyPI. First Run downloads the interpreter (~15 MB) from the jsDelivr CDN; after that everything executes locally and your code never leaves the device. Two honest limits: packages with compiled extensions cannot install (micropip will say so), and mypy is not offered — it ships as compiled wheels with no browser build, and a fake type-checker would be worse than none; the Ruff linter in the Python Formatter is the static check that runs here."},["noInput","widget","extras"])
);
function initPyPlay(){
  var d={py:null,ready:null};WIDGET.data.pp=d;
  function msg(t,ok){var m=$("ppMsg");m.textContent=t;m.className="msg "+(ok?"ok":"err");}
  function out(t){var o=$("ppOut");o.textContent+=t;if(o.textContent.length>60000)o.textContent=o.textContent.slice(-60000);}
  function ensure(){
    if(d.ready)return d.ready;
    msg("Downloading and booting CPython (Pyodide, ~15 MB)…",true);
    d.ready=fmtLoadScript("js:pyodide","https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js").then(function(){
      if(typeof loadPyodide==="undefined")throw new Error("The Pyodide script loaded but did not initialise — reload the page and try again.");
      /* The full distribution, not the npm package root: the npm root
         carries the interpreter core but NOT the optional wheels
         (micropip, packaging), so loadPackage("micropip") 404'd there
         and the package-install option could never work. */
      return loadPyodide({indexURL:"https://cdn.jsdelivr.net/pyodide/v0.26.4/full/"});
    }).then(function(py){
      d.py=py;
      py.setStdout({batched:function(s){out(s+"\n");}});
      py.setStderr({batched:function(s){out(s+"\n");}});
      msg("Python is ready — everything now runs locally in this tab.",true);
      return py;
    }).catch(function(e){d.ready=null;throw new Error("Pyodide could not be loaded — check your connection and try again. ("+(e&&e.message?e.message:e)+")");});
    return d.ready;
  }
  function withPkg(py){
    var pkg=($("ppPkg")&&$("ppPkg").value.trim())||"";
    if(!pkg)return Promise.resolve(py);
    msg("Installing "+pkg+" with micropip (pure-Python wheels only)…",true);
    return py.loadPackage("micropip").then(function(){
      return py.pyimport("micropip").install(pkg);
    }).then(function(){msg(pkg+" installed.",true);return py;});
  }
  $("ppRun").addEventListener("click",function(){
    var code=$("ppCode").value;
    ensure().then(withPkg).then(function(py){
      msg("Running…",true);
      return py.runPythonAsync(code).then(function(res){
        if(res!==undefined&&res!==null)out(String(res)+"\n");
        msg("Done.",true);
      });
    }).catch(function(e){
      var m=e&&e.message?e.message:String(e);
      out(m.replace(/^PythonError: /,"")+"\n");
      msg("The run ended with an error — the traceback is in the console.",false);
    });
  });
  $("ppAst").addEventListener("click",function(){
    ensure().then(function(py){
      py.globals.set("user_code",$("ppCode").value);
      return py.runPythonAsync("import ast\nprint(ast.dump(ast.parse(user_code), indent=2))").then(function(){msg("AST printed to the console — this tree is what formatters and linters walk.",true);});
    }).catch(function(e){out((e&&e.message?e.message:String(e))+"\n");msg("That code did not parse — the error is in the console.",false);});
  });
  $("ppClear").addEventListener("click",function(){$("ppOut").textContent="";});
}
TOOLS.push(
__lt("developer/js-playground-packages",{id:"js-playground-packages",cat:"Developer",name:"JavaScript Playground — Package Imports (esm.sh)",desc:"The JavaScript playground, with real npm packages: write ordinary import statements and bare specifiers (lodash, dayjs, zod, uuid…) are rewritten to the esm.sh CDN and loaded as ES modules inside a sandboxed frame that cannot touch this page. Console output and errors are captured beside the code. Packages load from esm.sh on every Run — that is a network call to a public CDN, named here plainly; nothing is installed and nothing is cached by the hub. TypeScript syntax is not stripped or type-checked — this runs JavaScript modules."},["noInput","widget","extras"])
);
function initJsPkg(){
  var btn=$("jpkRun"),frame=$("jpkFrame"),ta=$("jpkCode");
  if(!btn||!frame||!ta)return;
  function run(){
    var code=ta.value||"";
    code=code.replace(/(\bfrom\s*["'])([^"']+)(["'])/g,function(m,pre,spec,post){
      if(/^(https?:|\.|\/)/.test(spec))return m;
      return pre+"https://esm.sh/"+spec+post;
    }).replace(/(\bimport\s*["'])([^"']+)(["'])/g,function(m,pre,spec,post){
      if(/^(https?:|\.|\/)/.test(spec))return m;
      return pre+"https://esm.sh/"+spec+post;
    });
    var capture='<script>var _log=[];function _fmt(a){return a.map(function(x){try{return typeof x==="object"?JSON.stringify(x):String(x);}catch(e){return String(x);}}).join(" ");}["log","info","warn","error"].forEach(function(k){console[k]=function(){var line=(k==="log"?"":k.toUpperCase()+": ")+_fmt(Array.prototype.slice.call(arguments));_log.push(line);document.getElementById("out").textContent=_log.join("\\n");};});window.addEventListener("error",function(e){_log.push("ERROR: "+(e.message||"module failed to load — check the package name and your connection"));document.getElementById("out").textContent=_log.join("\\n");});window.addEventListener("unhandledrejection",function(e){_log.push("ERROR: "+(e.reason&&e.reason.message?e.reason.message:e.reason));document.getElementById("out").textContent=_log.join("\\n");});<\/script>';
    var user='<script type="module">\n'+code.replace(/<\/script/gi,"<\\/script")+'\n<\/script>';
    var doc='<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;background:#1c1712;color:#f0e6d2}pre{margin:0;padding:12px 14px;white-space:pre-wrap}</style></head><body><pre id="out">Loading modules from esm.sh…</pre>'+capture+user+'</body></html>';
    frame.srcdoc=doc;
  }
  btn.addEventListener("click",run);
  run();
}

/* ================= PER-TOOL DEPTH LAYER =================
   Every tool page gets, in the hub's own words: what goes in and what
   comes out (from the tool's real fields), a worked example line, an
   honest-limits note when the tool declares one, a short FAQ whose
   answers are true for that tool, and links to related tools in the
   same category. Generated from the tool's own registry data — nothing
   copied from anywhere. */
function appendToolGuide(box,t,kind){
  if(!box||!t)return;
  var faqs=[];
  var SP_BYOK_FAQ={"ai-settings":1,"ai-chatpdf-key":1,"ai-summarize-key":1,"ai-translate-key":1,"ai-rewrite-key":1,"ai-extract-key":1,"ai-vision-key":1,"ai-sheet-key":1,"ai-code-key":1};
  if(SP_BYOK_FAQ[t.id])faqs.push(["Does anything I type or upload leave my device?","Only when you press Run: this BYOK AI tool sends your content from your browser directly to the AI provider you chose, using your own API key. Stackpile never sees your content or key, and keys are session-only unless you tick Remember in AI Settings."]);
  else faqs.push(["Does anything I type or upload leave my device?","No. This tool runs entirely in this browser tab — your text and files are processed locally and are gone when you close the tab. Nothing is uploaded, stored or tracked."]);
  if(t.fileAccept){
    faqs.push(["What files does it accept?","It accepts "+t.fileAccept.replace(/,/g,", ")+". Pick the file with the button above, or drag and drop it onto the panel."]);
  }
  if(kind==="image"||t.special==="image"){
    faqs.push(["Will my photo lose quality?","Exports are rendered from your original file at the size the tool describes — previews on screen are lighter for speed, but the downloaded file is produced from the full-resolution original unless you chose to resize."]);
  }
  if(t.sample){
    faqs.push(["Can I try it before using my own data?","Yes — press Load sample (or just open the tool: most tools run their sample automatically) to see a worked example, then replace it with your own input."]);
  }
  if(/partial/i.test(t.name)||/Exact limit/i.test(t.desc)){
    faqs.push(["Are there limits I should know about?","Yes — this tool is deliberately honest about them: "+(t.desc.split(/Exact limit:/i)[1]||"see the description at the top of this page.").trim()]);
  }else{
    faqs.push(["Are there limits I should know about?","Only practical ones: very large inputs are bounded by your browser's memory, and a few formats depend on what this browser can encode or decode — when that happens the tool says so on the page instead of faking a result."]);
  }
  faqs.push(["What does it cost?","Nothing — no account, no sign-up, no per-use fee."]);
  faqs.push(["What do I get back?","Whatever the tool makes — text in the Output box (copy it or download it), or a finished file staged in the download bar. On iPhone, use Share / Save to Files from that bar to keep the file."]);
  var optLabels=[];
  ((t.extras||"")+" "+(t.fileOpts||"")).replace(/<label[^>]*>([^<]+)<\/label>/g,function(m,txt){var s=txt.replace(/\s+/g," ").trim();if(s&&optLabels.indexOf(s)<0)optLabels.push(s);return m;});
  if(optLabels.length){
    faqs.push(["What can I adjust on this tool?","The controls above the Run button: "+optLabels.slice(0,8).join(" · ")+". Change any of them and run again — your previous result is replaced, nothing is kept."]);
  }
  var exportTxt;
  if(kind==="file"||t.special==="pdf"){
    exportTxt="Finished files are staged in the Download bar under the panel — nothing downloads behind your back. It offers three real controls: Download (saves the file on desktop, Android and Safari), Share / Save to Files (the reliable save inside the iPhone app — pick Save to Files or Save Image in the sheet), and Open (views the file in a new tab, where the viewer's own share button can keep it). The file stays staged until you run another tool or clear the bar.";
  }else if(kind==="image"){
    exportTxt="The processed image appears in the panel with its own Download button, rendered from your original at full resolution unless you chose a smaller size. On iPhone, if a plain download does nothing inside the app, open the image and use the share sheet's Save Image instead.";
  }else if(kind==="widget"&&t.run){
    exportTxt="Press Run in the panel to produce the result, then copy or download it where the tool offers that — finished files are staged in the Download bar under the panel (on iPhone, Share / Save to Files there is the reliable save).";
  }else if(kind==="widget"){
    exportTxt="This tool works live in its panel — there is no separate export step unless the panel itself shows a Download button, in which case the file is staged in the Download bar under the panel (on iPhone, Share / Save to Files there is the reliable save).";
  }else{
    exportTxt="Results land in the Output box. Copy output puts the whole result on your clipboard; Download output saves it as a plain-text file through the Download bar (on iPhone, use Share / Save to Files there). Nothing is saved anywhere else — close the tab and it is gone.";
  }
  var exampleHtml="";
  if(t.sample){
    var sTxt=String(t.sample).split("\n")[0];if(sTxt.length>140)sTxt=sTxt.slice(0,140)+"…";
    exampleHtml='<h4 style="margin-top:12px">Worked example</h4><p>Press <b>Load sample</b> and the tool fills in a real example — its first line is <span class="mono">'+esc(sTxt)+'</span> — then press <b>Run</b> and read the result before swapping in your own input. That two-minute pass shows you the exact input format this tool expects, which is where most first tries go wrong.</p>';
  }
  var rel=TOOLS.filter(function(x){return x.cat===t.cat&&x.id!==t.id;}).slice(0,4);
  var h='<div class="st-faq" style="margin-top:14px"><h4>Export — how you keep the result</h4><p>'+esc(exportTxt)+'</p>'+exampleHtml+'<h4>Questions, answered</h4>'
    +faqs.map(function(f){return "<details style='margin:6px 0'><summary style='cursor:pointer;font-weight:600'>"+esc(f[0])+"</summary><p style='margin:4px 0 2px'>"+esc(f[1])+"</p></details>";}).join("");
  if(rel.length){
    h+='<h4 style="margin-top:12px">Also useful for this kind of work</h4><div class="st-bar">'
      +rel.map(function(r){return '<a class="act2" href="/tool/'+r.id+'" data-reltool="'+r.id+'">'+(typeof spToolIcon==="function"?spToolIcon(r,"cat-ico"):"")+esc(tName(r))+"</a>";}).join("")+"</div>";
  }
  h+="</div>";
  box.innerHTML+=h;
  Array.prototype.forEach.call(box.querySelectorAll("[data-reltool]"),function(b){
    b.addEventListener("click",function(e){if(typeof spNavClick!=="function"||spNavClick(e))gotoTool(b.getAttribute("data-reltool"));});
  });
}
(function(){
  /* Batch 24: the language doors are the header button + modal and the
     Settings select — all drive setLanguage(), which lazy-loads the
     tool-name dictionary for the picked language, then re-labels the
     whole interface. Session only; nothing is stored. */
  var s=document.getElementById("langSel");
  if(s)s.addEventListener("change",function(){setLanguage(s.value);});
  var btn=document.getElementById("langBtn");
  if(btn)btn.addEventListener("click",function(){openLangModal();});
  /* Batch 39: Settings moved from the footer link row to this header
     gear, next to the globe. Same Settings view, same openSettings(). */
  var sbtn=document.getElementById("setBtn");
  if(sbtn)sbtn.addEventListener("click",function(){openSettings();if(typeof syncNav==="function")syncNav();});
  var close=document.getElementById("langClose");
  if(close)close.addEventListener("click",function(){closeLangModal();});
  var modal=document.getElementById("langModal");
  if(modal)modal.addEventListener("click",function(e){if(e.target===modal)closeLangModal();});
  var search=document.getElementById("langSearch");
  if(search)search.addEventListener("input",function(){renderLangGrid(search.value);});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeLangModal();});
})();
/* ================= BATCH 48 — P2, the honest file-driven set =================
   Four tools the master audit filed under P2 because the live versions
   need a warehouse, a catalog or a TeX installation. These are the
   bring-a-file versions: drop the export you already have and the
   analysis runs entirely in this tab. Nothing here connects to a
   warehouse, runs a query, or phones a catalog. */

/* ---------- 1) Bring-a-file warehouse cost analysis ---------- */
TOOLS.push(
__lt("data-engineering/file-cost-analysis",{id:"file-cost-analysis",cat:"Data Engineering",name:"Warehouse Cost Analysis (from ACCOUNT_USAGE Export)",desc:"Drop a Snowflake ACCOUNT_USAGE export — QUERY_HISTORY or WAREHOUSE_METERING_HISTORY as CSV or JSON — or a BigQuery / Databricks job-history export, and get the cost breakdown a live connection would give you: totals, cost by warehouse, by user and by day, the most expensive queries, and waste flags. If the export carries credits (metering history) the money is exact at your credit price, with Snowflake's daily 10% cloud-services allowance applied (CREDITS_USED already includes cloud services, so they are never added twice); if it carries only query timings (query history) the tool attributes cost by wall-clock busy intervals — overlapping queries share the hour instead of each paying for it — using each row's WAREHOUSE_SIZE when present, and labels the result an estimate with the method printed. The file never leaves your device — there is no warehouse connection behind this tool."},["noInput","hideTextUI","widget","extras"])
);
var FC_SAMPLE="QUERY_ID,USER_NAME,ROLE_NAME,WAREHOUSE_NAME,START_TIME,EXECUTION_TIME,BYTES_SCANNED,ROWS_PRODUCED,QUERY_TYPE\n"
+"01b2c3d4-0001,ASHA,DATA_ENGINEER,ETL_WH,2026-12-01 02:00:04,842000,6442450944,182000000,INSERT\n"
+"01b2c3d4-0002,ASHA,DATA_ENGINEER,ETL_WH,2026-12-01 02:14:31,391000,3221225472,96400000,INSERT\n"
+"01b2c3d4-0003,RAVI,ANALYST,BI_WH,2026-12-01 08:03:12,12400,9126805504,4200,SELECT\n"
+"01b2c3d4-0004,RAVI,ANALYST,BI_WH,2026-12-01 08:03:19,11800,9019431321,3900,SELECT\n"
+"01b2c3d4-0005,PRIYA,ANALYST,BI_WH,2026-12-01 09:41:55,63200,1073741824,880000,SELECT\n"
+"01b2c3d4-0006,SVC_LOADER,LOADER,ETL_WH,2026-12-01 10:00:01,4500,0,240000,COPY\n"
+"01b2c3d4-0007,SVC_LOADER,LOADER,ETL_WH,2026-12-01 11:00:01,4300,0,238000,COPY\n"
+"01b2c3d4-0008,SVC_LOADER,LOADER,ETL_WH,2026-12-01 12:00:01,4600,0,241000,COPY\n"
+"01b2c3d4-0009,ASHA,DATA_ENGINEER,ETL_WH,2026-12-02 02:00:03,866000,6442450944,182400000,INSERT\n"
+"01b2c3d4-0010,MEERA,ANALYST,BI_WH,2026-12-02 08:15:44,221000,21474836480,12000,SELECT\n"
+"01b2c3d4-0011,MEERA,ANALYST,BI_WH,2026-12-02 08:19:02,198000,20401094656,11400,SELECT\n"
+"01b2c3d4-0012,RAVI,ANALYST,BI_WH,2026-12-02 09:02:37,910,134217728,640,SELECT\n"
+"01b2c3d4-0013,ASHA,DATA_ENGINEER,ETL_WH,2026-12-02 15:30:10,15400,536870912,2100000,UPDATE\n"
+"01b2c3d4-0014,PRIYA,ANALYST,BI_WH,2026-12-02 16:44:51,780,67108864,120,SELECT";
function fcFindCol(head,aliases){var low=head.map(function(h){return String(h).trim().toLowerCase();});for(var i=0;i<aliases.length;i++){var ix=low.indexOf(aliases[i]);if(ix>=0)return ix;}for(var j=0;j<low.length;j++){for(var k=0;k<aliases.length;k++){if(aliases[k].length>=5&&low[j].indexOf(aliases[k])>=0)return j;}}return -1;}
function fcDay(v){
  if(v===null||v===undefined||v==="")return "(no date)";
  var t=String(v).trim();
  if(/^\d{13}$/.test(t)||/^\d{10}$/.test(t)){var ms=t.length===10?+t*1000:+t;var d0=new Date(ms);return isNaN(d0)?"(no date)":d0.toISOString().slice(0,10);}
  var iso=t.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?\s*(Z|[+-]\d{2}:?\d{2})?)?/);
  if(iso){
    if(iso[7]){var d1=new Date(t.replace(" ","T"));if(!isNaN(d1))return d1.toISOString().slice(0,10);}
    return iso[1]+"-"+iso[2]+"-"+iso[3];
  }
  var slash=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if(slash){
    var a=+slash[1],b=+slash[2],dd,mm;
    if(a>12){dd=a;mm=b;}else if(b>12){mm=a;dd=b;}else{dd=a;mm=b;} /* ambiguous: DD/MM/YYYY */
    return slash[3]+"-"+String(mm).padStart(2,"0")+"-"+String(dd).padStart(2,"0");
  }
  var d2=new Date(t);
  return isNaN(d2)?t.slice(0,10):d2.toISOString().slice(0,10);
}
var fcBadNums=0,fcNegNums=0;
function fcNum(v){if(v===null||v===undefined||v==="")return 0;if(typeof v==="number"){if(!isFinite(v)){fcBadNums++;return 0;}if(v<0)fcNegNums++;return v;}var s=String(v).trim().replace(/^\$/,"").replace(/,/g,"");if(!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(s)){fcBadNums++;return 0;}var n=parseFloat(s);if(n<0)fcNegNums++;return n;}
function fcMoney(x){return "$"+x.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function fcBytes(b){if(!b)return "0 B";var u=["B","KB","MB","GB","TB","PB"],i=0;while(b>=1024&&i<u.length-1){b/=1024;i++;}return b.toFixed(b>=100?0:b>=10?1:2)+" "+u[i];}
function initFileCost(){
  var d={agg:null};WIDGET.data.fc=d;
  function msg(t,ok){var m=$("fcMsg");m.textContent=t;m.className="msg "+(ok?"ok":"err");}
  function readRows(text){
    text=(text||"").trim();if(!text)throw new Error("Paste an export or pick a file first.");
    if(text.charAt(0)==="{"||text.charAt(0)==="["){
      var j;try{j=JSON.parse(text);}catch(e){throw new Error("That looks like JSON but does not parse: "+e.message);}
      var arr=Array.isArray(j)?j:(j.rows||j.data||j.results||null);
      if(!arr||!arr.length||typeof arr[0]!=="object")throw new Error("JSON exports need an array of row objects (or an object with a rows array).");
      for(var ri=0;ri<arr.length;ri++){if(!arr[ri]||typeof arr[ri]!=="object"||Array.isArray(arr[ri]))throw new Error("JSON row "+(ri+1)+" is "+(arr[ri]===null?"null":"not an object")+" — every row must be an object of column values.");}
      var head=Object.keys(arr[0]);arr.forEach(function(r){Object.keys(r).forEach(function(k){if(head.indexOf(k)<0)head.push(k);});});
      return {head:head,rows:arr.map(function(r){return head.map(function(h){return r[h];});})};
    }
    var info=parseCSVInfo(text),rows=info.rows;
    if(rows.length<2)throw new Error("CSV/TSV exports need a header row plus at least one data row.");
    return {head:rows[0],rows:rows.slice(1).filter(function(r){return r.join("").trim()!=="";}),warnings:info.warnings};
  }
  function analyse(){
    fcBadNums=0;fcNegNums=0;
    var parsed;try{parsed=readRows($("fcIn").value);}catch(e){msg(e.message,false);return;}
    var head=parsed.head,rows=parsed.rows;
    var cWh=fcFindCol(head,["warehouse_name","warehouse","cluster_name"]);
    var cUser=fcFindCol(head,["user_name","user","created_by","username"]);
    var cCreditsTotal=fcFindCol(head,["credits_used","total_credits","credits"]);
    var cCompute=fcFindCol(head,["credits_used_compute"]);
    var cCsCheck=fcFindCol(head,["credits_used_cloud_services"]);
    function fcColName(i){return i>=0?String(head[i]).trim().toLowerCase():"";}
    if(cCreditsTotal>=0&&(cCreditsTotal===cCompute||cCreditsTotal===cCsCheck))cCreditsTotal=-1;
    if(cCompute>=0&&fcColName(cCompute)!=="credits_used_compute")cCompute=-1;
    var cCredits=cCreditsTotal>=0?cCreditsTotal:cCompute;
    var cWhSize=fcFindCol(head,["warehouse_size"]);
    if(cWhSize>=0&&fcColName(cWhSize)!=="warehouse_size")cWhSize=-1;
    var cCluster=fcFindCol(head,["cluster_number"]);
    if(cCluster>=0&&fcColName(cCluster)!=="cluster_number")cCluster=-1;
    var cCsCredits=fcFindCol(head,["credits_used_cloud_services"]);
    var cExec=fcFindCol(head,["execution_time","elapsed_time_ms","total_elapsed_time","duration_ms","elapsed_time"]);
    var cBytes=fcFindCol(head,["total_bytes_billed","bytes_billed","bytes_scanned","total_bytes_processed","bytes_processed"]);
    var cRowsOut=fcFindCol(head,["rows_produced","rows_returned","row_count"]);
    var cTime=fcFindCol(head,["start_time","creation_time","starttime","created_at","date"]);
    var cQid=fcFindCol(head,["query_id","job_id","id"]);
    var cQtext=fcFindCol(head,["query_text","statement_text","query","sql"]);
    var cQtype=fcFindCol(head,["query_type","statement_type","job_type"]);
    var kind=($("fcKind")&&$("fcKind").value)||"auto";
    var cBytesBilled=fcFindCol(head,["total_bytes_billed","bytes_billed"]);
    if(kind==="auto"){kind=cCredits>=0?"metering":(cBytesBilled>=0?"bigquery":(cBytes>=0&&cExec<0?"bigquery":"query"));}
    if(kind==="metering"&&cCredits<0){msg("Export type is set to WAREHOUSE_METERING_HISTORY but no credits column (CREDITS_USED / CREDITS_USED_COMPUTE) was found — check the export, or switch Export type to Auto-detect.",false);return;}
    if(kind==="bigquery"&&cBytes<0){msg("Export type is set to BigQuery but no bytes-billed/scanned column was found — check the export, or switch Export type to Auto-detect.",false);return;}
    var priceRaw=($("fcPrice")&&String($("fcPrice").value).trim())||"";
    var price=/^[+]?(\d+(\.\d*)?|\.\d+)$/.test(priceRaw)?parseFloat(priceRaw):NaN;
    if(isNaN(price)){msg("Price must be a plain number zero or above (got \""+priceRaw+"\") — fix the price box; no default was substituted.",false);return;}
    var bqDefaultRate=false;
    if(kind==="bigquery"&&price===3){price=6.25;bqDefaultRate=true;}
    var sizeRaw=($("fcSize")&&String($("fcSize").value).trim())||"";
    var sizeRate=/^[+]?(\d+(\.\d*)?|\.\d+)$/.test(sizeRaw)?parseFloat(sizeRaw):NaN;
    if(!(sizeRate>0)){msg("Warehouse size (credits/hr) must be a plain number above zero (got \""+sizeRaw+"\") — no default was substituted.",false);return;}
    var totalExecMs=0,totalBytes=0,totalCredits=0,totalCost=0;
    var byWh={},byUser={},byDay={},queries=[];
    function bump(map,key,cost,extra){if(!map[key])map[key]={cost:0,n:0,exec:0,bytes:0,credits:0};var m=map[key];m.cost+=cost;m.n++;if(extra){m.exec+=extra.exec||0;m.bytes+=extra.bytes||0;m.credits+=extra.credits||0;}}
    /* ---- metering credits: CREDITS_USED already includes cloud services.
       Billed cloud = cloud above 10% of that warehouse-day's compute. ---- */
    var meterCredits=null,cloudAllowance=0;
    if(kind==="metering"||(kind==="generic"&&cCredits>=0)||(kind!=="query"&&kind!=="bigquery"&&cCredits>=0)){
      var mGroups={};
      meterCredits=rows.map(function(r){
        var total=cCreditsTotal>=0?Math.max(0,fcNum(r[cCreditsTotal])):null;
        var cloud=cCsCredits>=0?Math.max(0,fcNum(r[cCsCredits])):0;
        var compute=cCompute>=0?Math.max(0,fcNum(r[cCompute])):(total!==null?Math.max(0,total-cloud):0);
        var base=total!==null?total:compute+cloud;
        var wh=cWh>=0?String(r[cWh]||"(none)"):"(all)";
        var day=cTime>=0?fcDay(r[cTime]):"(no date)";
        var gk=wh+"|"+day;
        if(!mGroups[gk])mGroups[gk]={compute:0,cloud:0};
        mGroups[gk].compute+=compute;mGroups[gk].cloud+=cloud;
        return {base:base,cloud:cloud,gk:gk};
      });
      var mReduction={};
      Object.keys(mGroups).forEach(function(gk){
        var g=mGroups[gk];
        mReduction[gk]=g.cloud>0?Math.min(g.cloud,0.1*g.compute):0;
        cloudAllowance+=mReduction[gk];
      });
      meterCredits=meterCredits.map(function(m){
        var g=mGroups[m.gk];
        var share=(g.cloud>0&&m.cloud>0)?mReduction[m.gk]*(m.cloud/g.cloud):0;
        return Math.max(0,m.base-share);
      });
    }
    /* ---- query-history attribution: wall-clock busy intervals per
       warehouse (union, so concurrency shares the hour), split by
       execution-time share, priced at each row's WAREHOUSE_SIZE. ---- */
    var queryCredits=null,usedSizeCol=false,unionFallback=false;
    if(!meterCredits&&kind!=="bigquery"){
      var SIZE_RATES={"x-small":1,"xsmall":1,"small":2,"medium":4,"large":8,"x-large":16,"xlarge":16,"2x-large":32,"2xlarge":32,"3x-large":64,"3xlarge":64,"4x-large":128,"4xlarge":128,"5x-large":256,"5xlarge":256,"6x-large":512,"6xlarge":512};
      function rowRate(r){
        if(cWhSize>=0){
          var v=String(r[cWhSize]||"").trim().toLowerCase();
          if(SIZE_RATES[v]){usedSizeCol=true;return SIZE_RATES[v];}
          var num=parseFloat(v);if(num>0){usedSizeCol=true;return num;}
        }
        return sizeRate;
      }
      queryCredits=rows.map(function(){return 0;});
      var byWhRows={};
      rows.forEach(function(r,i){
        var wh=cWh>=0?String(r[cWh]||"(none)"):"(all)";
        if(cCluster>=0&&r[cCluster]!==undefined&&String(r[cCluster])!=="")wh+="#"+String(r[cCluster]);
        (byWhRows[wh]=byWhRows[wh]||[]).push(i);
      });
      Object.keys(byWhRows).forEach(function(wh){
        var idxs=byWhRows[wh],events=[],totalEx=0,anyStart=false;
        idxs.forEach(function(i){
          var r=rows[i],ex=cExec>=0?Math.max(0,fcNum(r[cExec])):0;totalEx+=ex;
          var start=cTime>=0?Date.parse(String(r[cTime]||"").replace(" ","T")):NaN;
          if(!isNaN(start)&&ex>0){anyStart=true;events.push({t:start,i:i,delta:1,ex:ex,rate:rowRate(r)});events.push({t:start+ex,i:i,delta:-1,ex:ex,rate:rowRate(r)});}
        });
        if(!anyStart){
          /* no usable start times: fall back to execution share of summed busy time */
          unionFallback=true;
          idxs.forEach(function(i){
            var ex=cExec>=0?Math.max(0,fcNum(rows[i][cExec])):0;
            queryCredits[i]=totalEx>0?(totalEx/3600000)*rowRate(rows[i])*(ex/totalEx):0;
          });
          return;
        }
        events.sort(function(a,b){return a.t-b.t||b.delta-a.delta;});
        var activeEx=0,activeCount=0,rateCounts={},U=0,lastT=events[0].t,uStart={};
        function curRate(){var best=sizeRate;Object.keys(rateCounts).forEach(function(k){if(rateCounts[k]>0&&+k>best)best=+k;});return best;}
        events.forEach(function(ev){
          if(ev.t>lastT&&activeCount>0&&activeEx>0)U+=(ev.t-lastT)/3600000*curRate()/activeEx;
          lastT=ev.t;
          if(ev.delta>0){uStart[ev.i]=U;activeEx+=ev.ex;activeCount++;rateCounts[ev.rate]=(rateCounts[ev.rate]||0)+1;}
          else{queryCredits[ev.i]=ev.ex*(U-(uStart[ev.i]||0));activeEx-=ev.ex;activeCount--;rateCounts[ev.rate]--;}
        });
      });
    }
    rows.forEach(function(r,ri){
      var wh=cWh>=0?String(r[cWh]||"(none)"):"(all)";
      var user=cUser>=0?String(r[cUser]||"(unknown)"):"(unknown)";
      var ex=cExec>=0?Math.max(0,fcNum(r[cExec])):0;
      var by=cBytes>=0?Math.max(0,fcNum(r[cBytes])):0;
      var cr=cCredits>=0?fcNum(r[cCredits]):0;
      var cs=cCsCredits>=0?fcNum(r[cCsCredits]):0;
      var cost=0,credits=0;
      if(meterCredits){credits=meterCredits[ri];cost=credits*price;}
      else if(kind==="bigquery"){cost=(by/1099511627776)*price;credits=0;}
      else{credits=queryCredits?queryCredits[ri]:0;cost=credits*price;}
      totalExecMs+=ex;totalBytes+=by;totalCredits+=credits;totalCost+=cost;
      var extra={exec:ex,bytes:by,credits:credits};
      bump(byWh,wh,cost,extra);bump(byUser,user,cost,extra);
      var day=cTime>=0?fcDay(r[cTime]):"(no date)";if(day)bump(byDay,day,cost,extra);
      queries.push({id:cQid>=0?String(r[cQid]):"",user:user,wh:wh,exec:ex,bytes:by,cost:cost,credits:credits,type:cQtype>=0?String(r[cQtype]||""):"",text:cQtext>=0?String(r[cQtext]||"").slice(0,110):"",rowsOut:cRowsOut>=0?fcNum(r[cRowsOut]):0});
    });
    d.agg={byWh:byWh,byUser:byUser,byDay:byDay,totalCost:totalCost,kind:kind};
    function sorted(map){return Object.keys(map).map(function(k){return [k,map[k]];}).sort(function(a,b){return b[1].cost-a[1].cost;});}
    function barTable(title,map,unit){
      var arr=sorted(map);if(!arr.length)return "";
      var max=arr[0][1].cost||1;
      var h='<label class="f">'+esc(title)+'</label><table style="border-collapse:collapse;font-size:.84rem;min-width:100%"><thead><tr><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:left">Name</th><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:left">Share of cost</th><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:right">Cost</th><th style="border:1.5px solid var(--ink);padding:5px 8px;text-align:right">Rows</th></tr></thead><tbody>';
      var shown=arr.slice(0,15),rest=arr.slice(15);
      shown.forEach(function(kv){
        var pct=totalCost>0?(kv[1].cost/totalCost*100):0;
        h+='<tr><td style="border:1.5px solid var(--ink);padding:5px 8px"><b>'+esc(kv[0])+'</b></td><td style="border:1.5px solid var(--ink);padding:5px 8px;min-width:130px"><div style="background:var(--teal,#0e7a5f);height:10px;border-radius:5px;width:'+Math.max(2,kv[1].cost/max*100)+'"></div>'+pct.toFixed(1)+'%</td><td style="border:1.5px solid var(--ink);padding:5px 8px;text-align:right">'+fcMoney(kv[1].cost)+'</td><td style="border:1.5px solid var(--ink);padding:5px 8px;text-align:right">'+kv[1].n.toLocaleString()+'</td></tr>';
      });
      if(rest.length){
        var oc=rest.reduce(function(a,kv){return a+kv[1].cost;},0),on=rest.reduce(function(a,kv){return a+kv[1].n;},0);
        var opct=totalCost>0?(oc/totalCost*100):0;
        h+='<tr><td style="border:1.5px solid var(--ink);padding:5px 8px"><b>Other ('+rest.length+' more)</b></td><td style="border:1.5px solid var(--ink);padding:5px 8px;min-width:130px"><div style="background:var(--teal,#0e7a5f);height:10px;border-radius:5px;width:'+Math.max(2,oc/max*100)+'%"></div>'+opct.toFixed(1)+'%</td><td style="border:1.5px solid var(--ink);padding:5px 8px;text-align:right">'+fcMoney(oc)+'</td><td style="border:1.5px solid var(--ink);padding:5px 8px;text-align:right">'+on.toLocaleString()+'</td></tr>';
      }
      return h+'</tbody></table>';
    }
    var exact=(kind==="metering"||(kind==="generic"&&!!meterCredits));
    var sum=$("fcSummary");sum.hidden=false;
    sum.innerHTML='<b>'+(exact?"Cost (exact — credits in the export)":"Estimated cost ("+(kind==="bigquery"?"bytes billed":"time-share attribution")+')')+': '+fcMoney(totalCost)+'</b>'
      +'<br>Rows analysed: '+rows.length.toLocaleString()+(cCredits>=0||kind!=="bigquery"?' · Credits: '+totalCredits.toFixed(2):'')
      +' · Total runtime: '+(totalExecMs/3600000).toFixed(2)+' h · Data scanned/billed: '+fcBytes(totalBytes)
      +'<br>Rate used: '+fcMoney(price)+(kind==="bigquery"?" per TB billed":" per credit")+(exact||kind==="bigquery"?"":usedSizeCol?" · Warehouse size from WAREHOUSE_SIZE column":" · Warehouse size assumed: "+sizeRate+" credits/hr");
    $("fcTables").innerHTML=barTable("Cost by warehouse",byWh)+barTable("Cost by user",byUser)+barTable("Cost by day",byDay);
    /* report */
    var out=[];
    out.push("WAREHOUSE COST ANALYSIS — from a file export ("+kind+")");
    out.push(exact?"Money basis (exact): credits in the export × "+fcMoney(price)+" per credit. CREDITS_USED already includes cloud-services credits, so they are not added again"+(cloudAllowance>0?"; Snowflake's daily 10% cloud-services allowance removed "+cloudAllowance.toFixed(2)+" unbilled credits":"")+".":"Money basis: ESTIMATE. "+(kind==="bigquery"?"Bytes billed × "+fcMoney(price)+" per TB.":(unionFallback?"No usable start times were found, so each query is charged its execution-time share of summed busy time":"Each warehouse is charged for its wall-clock busy intervals (the union of query start→end, so overlapping queries share the hour rather than each paying for it), split between concurrent queries by execution-time share")+", priced at "+(usedSizeCol?"each row's WAREHOUSE_SIZE":"the picked "+sizeRate+" credits/hr")+" × "+fcMoney(price)+"/credit. Idle/auto-suspend time between queries is not in QUERY_HISTORY, so this attributes the busy bill — it does not re-measure it."));
    if(bqDefaultRate)out.push("Rate note: BigQuery priced at the $6.25/TB on-demand list default (the price box still held the $3.00 Snowflake-credit default) — set the price box to your contracted $/TB to override.");
    (parsed.warnings||[]).forEach(function(w){out.push("⚠ "+w);});
    if(fcNegNums)out.push("⚠ "+fcNegNums+" negative numeric value(s) in the export were clamped to 0 (credits/bytes/time cannot be negative) — check the export if that was not expected.");
    if(fcBadNums)out.push("⚠ "+fcBadNums+" non-numeric value(s) in numeric columns were read as 0 — check the export for text like \"3abc\" in credits/bytes/time columns.");
    out.push("Total: "+fcMoney(totalCost)+" across "+rows.length+" rows · runtime "+(totalExecMs/3600000).toFixed(2)+" h · scanned "+fcBytes(totalBytes));
    out.push("","BY WAREHOUSE");
    sorted(byWh).forEach(function(kv){out.push("  "+kv[0]+": "+fcMoney(kv[1].cost)+" ("+(totalCost?kv[1].cost/totalCost*100:0).toFixed(1)+"%) · "+kv[1].n+" rows · "+(kv[1].exec/60000).toFixed(1)+" min busy");});
    out.push("","BY USER");
    var userArr=sorted(byUser);
    userArr.slice(0,15).forEach(function(kv){out.push("  "+kv[0]+": "+fcMoney(kv[1].cost)+" · "+kv[1].n+" queries");});
    if(userArr.length>15){var restU=userArr.slice(15);out.push("  Other ("+restU.length+" more users): "+fcMoney(restU.reduce(function(a,kv){return a+kv[1].cost;},0))+" · "+restU.reduce(function(a,kv){return a+kv[1].n;},0)+" queries — shown so BY USER reconciles to the total.");}
    out.push("","BY DAY");
    Object.keys(byDay).sort().forEach(function(k){out.push("  "+k+": "+fcMoney(byDay[k].cost)+" · "+byDay[k].n+" rows");});
    var topQ=queries.slice().sort(function(a,b){return b.cost-a.cost;}).slice(0,10);
    out.push("","MOST EXPENSIVE QUERIES");
    topQ.forEach(function(q,i){out.push("  "+(i+1)+". "+fcMoney(q.cost)+" · "+(q.exec/1000).toFixed(1)+"s · "+fcBytes(q.bytes)+" scanned · "+q.user+" on "+q.wh+(q.id?" · "+q.id:"")+(q.text?"\n     "+q.text.replace(/\s+/g," "):""));});
    out.push("","WASTE FLAGS (heuristics — verify before acting)");
    var flags=[];
    var tiny=queries.filter(function(q){return q.exec>0&&q.exec<1000;});
    if(queries.length&&tiny.length/queries.length>0.25)flags.push("• "+tiny.length+" of "+queries.length+" queries ran under 1 second ("+Math.round(tiny.length/queries.length*100)+"%). Swarms of tiny queries are what push cloud-services credits past the free 10% allowance — batch or cache them.");
    var heavyScan=queries.filter(function(q){return q.bytes>1073741824&&q.rowsOut>0&&q.bytes/Math.max(1,q.rowsOut)>1048576;});
    if(heavyScan.length)flags.push("• "+heavyScan.length+" queries scanned >1 MB per row produced — full-scan shape. Check partition/clustering keys and selective filters on those first.");
    var topWh=sorted(byWh)[0];
    if(topWh&&totalCost>0&&topWh[1].cost/totalCost>0.7)flags.push("• One warehouse ("+topWh[0]+") is "+(topWh[1].cost/totalCost*100).toFixed(0)+"% of spend — right-size and auto-suspend settings there move the whole bill.");
    if(!flags.length)flags.push("• No flags tripped on this export. That says nothing about idle time between queries — metering history with auto-suspend gaps is the export that shows idle burn.");
    out=out.concat(flags);
    out.push("","Method & limits: parsed locally from the file you provided; no warehouse was contacted. "+(exact?"Credits are taken as exported, with the daily 10% cloud-services allowance applied where cloud-services credits are present — storage, data transfer and serverless features outside this export are not in these totals.":"For an exact bill, export WAREHOUSE_METERING_HISTORY (it carries real credits) and run it through this same tool."));
    $("fcOut").value=out.join("\n");
    msg("Analysed "+rows.length+" rows — "+fcMoney(totalCost)+(exact?" (exact, from exported credits).":" (estimate — method printed in the report)."),true);
  }
  $("fcRun").addEventListener("click",analyse);
  $("fcSample").addEventListener("click",function(){$("fcIn").value=FC_SAMPLE;$("fcKind").value="auto";analyse();});
  $("fcCsv").addEventListener("click",function(){
    if(!d.agg){msg("Analyse an export first — then the breakdown can be downloaded.",false);return;}
    var lines=["section,name,cost_usd,rows"];
    [["warehouse",d.agg.byWh],["user",d.agg.byUser],["day",d.agg.byDay]].forEach(function(pair){
      Object.keys(pair[1]).forEach(function(k){lines.push(pair[0]+","+csvEscape(k)+","+pair[1][k].cost.toFixed(2)+","+pair[1][k].n);});
    });
    dlBlob(new Blob([lines.join("\n")],{type:"text/csv"}),"cost-breakdown.csv");
  });
  $("fcFile").addEventListener("change",function(){
    var f=this.files&&this.files[0];if(!f)return;
    f.text().then(function(t){$("fcIn").value=t;analyse();}).catch(function(e){msg("Could not read that file: "+e.message,false);});
  });
  var wrap=$("fcIn");
  wrap.addEventListener("dragover",function(e){e.preventDefault();});
  wrap.addEventListener("drop",function(e){e.preventDefault();var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)f.text().then(function(t){$("fcIn").value=t;analyse();});});
}

/* ---------- 2) dbt manifest-driven lineage ---------- */
TOOLS.push(
__lt("data-engineering/dbt-manifest-lineage",{id:"dbt-manifest-lineage",cat:"Data Engineering",name:"dbt Manifest Lineage (from manifest.json)",desc:"Drop a dbt manifest.json — the file dbt writes to target/manifest.json on every run — and get the lineage a live catalog would draw, without connecting to one: the drawn model graph (download as SVG), the safe build order, per-model upstream and downstream, test coverage per model, orphan and most-relied-on models, an impact analysis for any model, and column lineage read from each model's compiled_code (output column ← upstream table.column; SELECT * and missing compiled_code are stated, not faked). Parsed entirely in this tab from the manifest you provide; no dbt run, no warehouse, no catalog."},["noInput","hideTextUI","widget","extras"])
);
var MF_SAMPLE_OBJ={metadata:{dbt_version:"1.9.0",adapter_type:"snowflake",project_name:"analytics"},
 nodes:{
  "model.analytics.stg_orders":{resource_type:"model",name:"stg_orders",package_name:"analytics",depends_on:{nodes:["source.analytics.raw.orders"]},columns:{order_id:{name:"order_id"},customer_id:{name:"customer_id"},total:{name:"total"}},compiled_code:"select order_id, customer_id, total from analytics.raw.orders"},
  "model.analytics.stg_customers":{resource_type:"model",name:"stg_customers",package_name:"analytics",depends_on:{nodes:["source.analytics.raw.customers"]},columns:{customer_id:{name:"customer_id"},email:{name:"email"},region:{name:"region"}},compiled_code:"select customer_id, email, region from analytics.raw.customers"},
  "model.analytics.fct_orders":{resource_type:"model",name:"fct_orders",package_name:"analytics",depends_on:{nodes:["model.analytics.stg_orders","model.analytics.stg_customers"]},columns:{order_id:{name:"order_id"},customer_id:{name:"customer_id"},total:{name:"total"},customer_email:{name:"customer_email"}},compiled_code:"select o.order_id, o.customer_id, o.total, c.email as customer_email from analytics.stg_orders o join analytics.stg_customers c on c.customer_id = o.customer_id"},
  "model.analytics.mart_customer_value":{resource_type:"model",name:"mart_customer_value",package_name:"analytics",depends_on:{nodes:["model.analytics.fct_orders"]},columns:{customer_id:{name:"customer_id"},lifetime_value:{name:"lifetime_value"}},compiled_code:"select customer_id, sum(total) as lifetime_value from analytics.fct_orders group by customer_id"},
  "model.analytics.stg_legacy_feed":{resource_type:"model",name:"stg_legacy_feed",package_name:"analytics",depends_on:{nodes:["source.analytics.raw.legacy_feed"]},columns:{id:{name:"id"}}},
  "test.analytics.not_null_stg_orders_order_id.abc":{resource_type:"test",name:"not_null_stg_orders_order_id",depends_on:{nodes:["model.analytics.stg_orders"]}},
  "test.analytics.unique_fct_orders_order_id.def":{resource_type:"test",name:"unique_fct_orders_order_id",depends_on:{nodes:["model.analytics.fct_orders"]}},
  "test.analytics.relationships_fct_orders.ghi":{resource_type:"test",name:"relationships_fct_orders",depends_on:{nodes:["model.analytics.fct_orders","model.analytics.stg_customers"]}}
 },
 sources:{
  "source.analytics.raw.orders":{resource_type:"source",name:"orders",source_name:"raw"},
  "source.analytics.raw.customers":{resource_type:"source",name:"customers",source_name:"raw"},
  "source.analytics.raw.legacy_feed":{resource_type:"source",name:"legacy_feed",source_name:"raw"}
 },
 exposures:{"exposure.analytics.exec_dashboard":{name:"exec_dashboard",depends_on:{nodes:["model.analytics.mart_customer_value"]}}}
};
function mfShort(uid){var p=String(uid).split(".");if(p[0]==="source")return p.slice(2).join(".");if(/^v\d+$/.test(p[p.length-1])&&p.length>2)return p[p.length-2]+"."+p[p.length-1];return p[p.length-1];}
function initDbtManifest(){
  var d={graph:null,svg:""};WIDGET.data.mf=d;
  function msg(t,ok){var m=$("mfMsg");m.textContent=t;m.className="msg "+(ok?"ok":"err");}
  function build(){
    var text=($("mfIn").value||"").trim();
    if(!text){msg("Paste a manifest.json or pick the file first.",false);return;}
    var man;try{man=JSON.parse(text);}catch(e){msg("That is not valid JSON: "+e.message,false);return;}
    if(!man||typeof man!=="object"||Array.isArray(man)||(!man.nodes&&!man.sources)){msg("No nodes or sources in this JSON — a dbt manifest has both. Check you picked target/manifest.json.",false);return;}
    if((man.nodes&&typeof man.nodes!=="object")||Array.isArray(man.nodes)||(man.sources&&typeof man.sources!=="object")||Array.isArray(man.sources)){msg("This JSON has nodes/sources in the wrong shape — a dbt manifest stores them as objects keyed by unique_id. Check you picked target/manifest.json (not run_results.json or catalog.json).",false);return;}
    if(!Object.keys(man.nodes||{}).length&&!Object.keys(man.sources||{}).length){msg("This manifest is empty — 0 nodes and 0 sources. Run dbt compile/parse first, then use the fresh target/manifest.json.",false);return;}
    var nodes={}; /* shortName -> {uid,type,deps:[short],tests:n,columns:[],pkg} */
    var uidToShort={},mfWarnings=[],mfCollisions={};
    function reg(uid,obj){
      var s=mfShort(uid);uidToShort[uid]=s;
      if(nodes[s]&&nodes[s].uid!==uid){mfCollisions[s]=mfCollisions[s]||[nodes[s].uid];if(mfCollisions[s].indexOf(uid)<0)mfCollisions[s].push(uid);}
      if(!nodes[s])nodes[s]={uid:uid,type:(obj&&obj.resource_type)||"?",deps:[],tests:0,columns:(obj&&obj.columns)?Object.keys(obj.columns):[],pkg:(obj&&obj.package_name)||"",compiled:(obj&&(obj.compiled_code||obj.compiled_sql))||"",relation:(obj&&obj.relation_name)||"",objName:(obj&&obj.name)||"",sourceName:(obj&&obj.source_name)||""};
      return nodes[s];
    }
    Object.keys(man.sources||{}).forEach(function(uid){reg(uid,man.sources[uid]);});
    Object.keys(man.nodes||{}).forEach(function(uid){reg(uid,man.nodes[uid]);});
    var testAttach={};
    Object.keys(man.nodes||{}).forEach(function(uid){
      var o=man.nodes[uid];if(o.resource_type!=="test"&&o.resource_type!=="unit_test")return;
      (o.depends_on&&o.depends_on.nodes||[]).forEach(function(dep){if(nodes[mfShort(dep)]&&man.nodes[dep]&&man.nodes[dep].resource_type!=="test"&&man.nodes[dep].resource_type!=="unit_test")testAttach[mfShort(dep)]=(testAttach[mfShort(dep)]||0)+1;});
    });
    Object.keys(nodes).forEach(function(s){
      var o=(man.nodes&&man.nodes[nodes[s].uid])||(man.sources&&man.sources[nodes[s].uid])||{};
      nodes[s].tests=testAttach[s]||0;
      (o.depends_on&&o.depends_on.nodes||[]).forEach(function(dep){
        if(!uidToShort[dep]){mfWarnings.push(s+" depends on "+dep+", which is not in this manifest (deleted model, missing package, or a stale manifest) — that edge is not drawn.");return;}
        var ds=uidToShort[dep];
        if(ds===s){mfWarnings.push(s+" depends on itself ("+dep+") — a self-dependency dbt would reject; check for a stale or hand-edited manifest.");return;}
        if(nodes[ds]&&nodes[s].deps.indexOf(ds)<0)nodes[s].deps.push(ds);
      });
    });
    var graphNodes=Object.keys(nodes).filter(function(s){return nodes[s].type!=="test"&&nodes[s].type!=="unit_test";});
    d.graph={nodes:nodes,list:graphNodes};
    /* depth = longest path from a root */
    var depth={};graphNodes.forEach(function(s){depth[s]=0;});
    var changed=true,g=0;
    while(changed&&g++<=graphNodes.length){changed=false;graphNodes.forEach(function(s){nodes[s].deps.forEach(function(dep){if(depth[dep]!==undefined&&depth[s]<=depth[dep]){depth[s]=depth[dep]+1;changed=true;}});});}
    var mfCycle=changed; /* depths still rising at the cap means a dependency cycle */
    var layers={};graphNodes.forEach(function(s){(layers[depth[s]]=layers[depth[s]]||[]).push(s);});
    var BW=196,BH=46,GX=84,GY=20,PAD=14,pos={},maxX=0,maxY=0;
    Object.keys(layers).forEach(function(dp){var x=PAD+(+dp)*(BW+GX),y=PAD;layers[dp].forEach(function(s){pos[s]={x:x,y:y};y+=BH+GY;});maxX=Math.max(maxX,x+BW);maxY=Math.max(maxY,y);});
    var colFor={source:"#8a6d3b",model:"var(--teal,#0e7a5f)",seed:"#5b5ea6",snapshot:"#5b5ea6"};
    var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+(maxX+PAD)+'" height="'+(maxY+PAD)+'" viewBox="0 0 '+(maxX+PAD)+' '+(maxY+PAD)+'" font-family="ui-monospace, Menlo, Consolas, monospace">';
    graphNodes.forEach(function(n){nodes[n].deps.forEach(function(u){if(!pos[u]||!pos[n])return;var x1=pos[u].x+BW,y1=pos[u].y+BH/2,x2=pos[n].x,y2=pos[n].y+BH/2,mx=Math.max(26,(x2-x1)/2);s+='<path d="M'+x1+' '+y1+' C '+(x1+mx)+' '+y1+', '+(x2-mx)+' '+y2+', '+x2+' '+y2+'" fill="none" stroke="var(--teal,#0e7a5f)" stroke-width="2"/><path d="M'+x2+' '+y2+' l -9 -4.5 v 9 z" fill="var(--teal,#0e7a5f)"/>';});});
    graphNodes.forEach(function(n){var p=pos[n];var c=colFor[nodes[n].type]||"#444";s+='<g><rect x="'+(p.x+3)+'" y="'+(p.y+3)+'" width="'+BW+'" height="'+BH+'" rx="9" fill="var(--ink,#26190e)" opacity="0.85"/><rect x="'+p.x+'" y="'+p.y+'" width="'+BW+'" height="'+BH+'" rx="9" fill="var(--paper,#fffdf7)" stroke="'+c+'" stroke-width="2.5"/><text x="'+(p.x+10)+'" y="'+(p.y+20)+'" font-size="12" font-weight="700" fill="var(--ink,#26190e)">'+esc(n.length>25?n.slice(0,24)+"…":n)+'</text><text x="'+(p.x+10)+'" y="'+(p.y+37)+'" font-size="10" fill="var(--ink-2,#7d6c57)">'+esc(nodes[n].type)+(nodes[n].tests?" · "+nodes[n].tests+" test"+(nodes[n].tests>1?"s":""):" · no tests")+'</text></g>';});
    s+="</svg>";d.svg=s;$("mfGraph").innerHTML=s;
    var sel=$("mfImpact");sel.innerHTML=graphNodes.map(function(n){return '<option value="'+esc(n)+'">'+esc(n)+'</option>';}).join("");
    /* report */
    var order=graphNodes.slice().sort(function(a,b){return depth[a]-depth[b]||a.localeCompare(b);});
    var models=graphNodes.filter(function(s){return nodes[s].type==="model";});
    var tested=models.filter(function(s){return nodes[s].tests>0;});
    var down={};graphNodes.forEach(function(s){down[s]=[];});
    graphNodes.forEach(function(s){nodes[s].deps.forEach(function(dep){if(down[dep])down[dep].push(s);});});
    function downstream(start){var seen={},q=[start],out=[];while(q.length){var n=q.shift();(down[n]||[]).forEach(function(t){if(!seen[t]){seen[t]=1;out.push(t);q.push(t);}});}return out;}
    d.downstream=downstream;
    d.exposuresFor=function(start,downList){
      var affected={};affected[start]=1;(downList||[]).forEach(function(x){affected[x]=1;});
      var names=[];
      Object.keys(man.exposures||{}).forEach(function(k){
        var deps=(man.exposures[k].depends_on&&man.exposures[k].depends_on.nodes)||[];
        if(deps.some(function(u){return affected[mfShort(u)];}))names.push(man.exposures[k].name||k);
      });
      return names;
    };
    var orphans=models.filter(function(s){return nodes[s].deps.length===0;});
    var leaves=models.filter(function(s){return !(down[s]||[]).length&&!(man.exposures&&Object.keys(man.exposures).some(function(k){return (man.exposures[k].depends_on&&man.exposures[k].depends_on.nodes||[]).some(function(u){return mfShort(u)===s;});}));});
    var fanout=graphNodes.slice().sort(function(a,b){return downstream(b).length-downstream(a).length;}).slice(0,5);
    var out=[];
    out.push("DBT MANIFEST LINEAGE — "+(man.metadata&&man.metadata.project_name?man.metadata.project_name:"project")+(man.metadata&&man.metadata.dbt_version?" · dbt "+man.metadata.dbt_version:"")+(man.metadata&&man.metadata.adapter_type?" · "+man.metadata.adapter_type:""));
    var typeCounts={};graphNodes.forEach(function(x){typeCounts[nodes[x].type]=(typeCounts[nodes[x].type]||0)+1;});
    var typeSummary=Object.keys(typeCounts).sort().map(function(t){return typeCounts[t]+" "+t+(typeCounts[t]>1?"s":"");}).join(", ");
    out.push(graphNodes.length+" nodes in the graph ("+typeSummary+") · test coverage: "+tested.length+" of "+models.length+" models have at least one test ("+(models.length?Math.round(tested.length/models.length*100):0)+"%).");
    out.push("",mfCycle?"BUILD ORDER (⚠ contains a cycle — NOT a safe run sequence)":"BUILD ORDER (safe dbt run sequence)","  "+order.join(" → "));
    out.push("","PER-MODEL LINEAGE");
    order.forEach(function(n){out.push("  "+n+" ["+nodes[n].type+"] ← "+(nodes[n].deps.length?nodes[n].deps.join(", "):"(root)")+(nodes[n].columns.length?" · columns: "+nodes[n].columns.join(", "):"")+(nodes[n].type==="model"?" · tests: "+nodes[n].tests:""));});
    out.push("","COLUMN LINEAGE (output column \u2190 upstream table.column, from compiled_code)");
    var noCompiled=[],starModels=[];
    order.forEach(function(n){
      if(nodes[n].type!=="model")return;
      var code=nodes[n].compiled;
      if(!code||!String(code).trim()){noCompiled.push(n);return;}
      var parsed=null;
      try{parsed=p1ParseLineage(String(code));}catch(e){parsed=null;}
      var entry=parsed&&(parsed["(this model)"]||parsed[n]||null);
      if(!entry&&parsed){var pk=Object.keys(parsed).filter(function(k){return Object.keys(parsed[k].cols).length;});if(pk.length)entry=parsed[pk[0]];}
      if(entry&&entry.star&&!Object.keys(entry.cols).length){starModels.push(n);return;}
      if(!entry||!Object.keys(entry.cols).length){
        out.push("  "+n+": compiled_code present, but no column mapping could be read from it (expression/CTE shape this static pass cannot attribute) — not faked.");
        return;
      }
      out.push("  "+n+":");
      Object.keys(entry.cols).forEach(function(c){
        var srcText=entry.cols[c].map(function(sc){
          if(!sc.table)return "?."+sc.col+" (unqualified — more than one upstream, attribution unknown)";
          var depMatch=nodes[n].deps.filter(function(dep){
            return dep.toLowerCase()===sc.table.toLowerCase()
              ||dep.split(".").pop().toLowerCase()===sc.table.toLowerCase()
              ||(nodes[dep]&&nodes[dep].objName&&nodes[dep].objName.toLowerCase()===sc.table.toLowerCase())
              ||(nodes[dep]&&nodes[dep].relation&&nodes[dep].relation.replace(/["`\[\]]/g,"").split(".").pop().toLowerCase()===sc.table.toLowerCase());
          })[0];
          return (depMatch||sc.table)+"."+sc.col+(depMatch?"":" (not a manifest dependency of "+n+" — check for a hard-coded table)");
        }).join(", ");
        out.push("    "+c+"  \u2190  "+srcText);
      });
      if(entry.star)out.push("    + SELECT * in the compiled SQL: star-expanded columns are not listed (that needs catalog.json) — only the explicit columns above are mapped.");
    });
    if(starModels.length)out.push("  SELECT * models (columns cannot be expanded without catalog.json, so no column mapping is claimed): "+starModels.join(", ")+". Declared columns are in PER-MODEL LINEAGE above.");
    if(noCompiled.length)out.push("  No compiled_code in the manifest for: "+noCompiled.slice(0,20).join(", ")+(noCompiled.length>20?" and "+(noCompiled.length-20)+" more":"")+" — run dbt compile (a parse-only manifest has no compiled SQL), then column lineage can be read. Nothing is guessed for these.");
    out.push("","MOST RELIED-ON (largest downstream blast radius)");
    fanout.forEach(function(n){out.push("  "+n+": "+downstream(n).length+" downstream node(s)");});
    out.push("","FINDINGS");
    if(mfCycle)out.push("  • ⚠ Dependency cycle detected — depths never settle, so the build order above violates at least one edge. dbt itself forbids cycles; this manifest is stale or hand-edited. Find the loop before trusting any order here.");
    Object.keys(mfCollisions).forEach(function(s){out.push("  • Name collision: "+mfCollisions[s].join(" and ")+" both shorten to '"+s+"' and are merged into one node above — upstream/downstream for '"+s+"' mixes both. Rename one model or read the manifest by unique_id.");});
    mfWarnings.forEach(function(w){out.push("  • "+w);});
    if(orphans.length)out.push("  • Models with no upstream in the manifest: "+orphans.join(", ")+" — check for a missing ref()/source() or a model reading a table dbt does not know about.");
    var untested=models.filter(function(s){return nodes[s].tests===0;});
    if(untested.length)out.push("  • Models with no tests: "+untested.join(", ")+".");
    if(leaves.length)out.push("  • Leaf models nothing consumes (and no exposure claims): "+leaves.join(", ")+" — candidates for retirement, or the exposure/BI dependency lives outside dbt.");
    if(man.exposures&&Object.keys(man.exposures).length){out.push("  • Exposures: "+Object.keys(man.exposures).map(function(k){return man.exposures[k].name||k;}).join(", ")+".");}
    if(!orphans.length&&!untested.length&&!mfCycle&&!mfWarnings.length&&!Object.keys(mfCollisions).length)out.push("  • No orphans and every model carries a test. The graph is as healthy as a manifest can show.");
    out.push("","Static limits: the manifest is what dbt compiled at its last run — a stale manifest draws a stale graph. Column lineage is a static read of compiled_code: explicit select-list columns are mapped to upstream table.column and joined to the manifest dependencies; SELECT * cannot be expanded without catalog.json, unqualified columns with several upstreams stay unattributed, and models without compiled_code are listed rather than guessed.");
    $("mfOut").value=out.join("\n");
    msg("Parsed "+graphNodes.length+" nodes from the manifest — graph drawn above.",true);
  }
  $("mfRun").addEventListener("click",build);
  $("mfSample").addEventListener("click",function(){$("mfIn").value=JSON.stringify(MF_SAMPLE_OBJ,null,2);build();});
  $("mfSvg").addEventListener("click",function(){if(!d.svg){msg("Draw the lineage first.",false);return;}dlBlob(new Blob([d.svg.replace(/var\(--paper,#fffdf7\)/g,"#fffdf7").replace(/var\(--ink,#26190e\)/g,"#26190e").replace(/var\(--ink-2,#7d6c57\)/g,"#7d6c57").replace(/var\(--teal,#0e7a5f\)/g,"#0e7a5f")],{type:"image/svg+xml"}),"dbt-lineage.svg");});
  $("mfCsv").addEventListener("click",function(){
    if(!d.graph){msg("Draw the lineage first.",false);return;}
    var lines=["upstream,downstream,type"];
    d.graph.list.forEach(function(n){d.graph.nodes[n].deps.forEach(function(dep){lines.push(csvEscape(dep)+","+csvEscape(n)+","+d.graph.nodes[n].type);});});
    dlBlob(new Blob([lines.join("\n")],{type:"text/csv"}),"dbt-lineage-edges.csv");
  });
  $("mfImpactBtn").addEventListener("click",function(){
    if(!d.graph){build();if(!d.graph)return;}
    var start=$("mfImpact").value;var down=d.downstream(start);
    var expDown=d.exposuresFor?d.exposuresFor(start,down):[];
    var rep=["IMPACT: "+start+" changes or breaks","Downstream (direct + transitive): "+(down.length?down.join(", "):"nothing in the model graph."),expDown.length?"Exposures fed by it (directly or through downstream models): "+expDown.join(", ")+".":"No exposure in this manifest claims it or its downstream models.","Blast radius: "+down.length+" of "+d.graph.list.length+" nodes"+(expDown.length?" plus "+expDown.length+" exposure(s)":"")+"."].join("\n");
    $("mfOut").value=rep+"\n\n———\n"+$("mfOut").value;
  });
  $("mfFile").addEventListener("change",function(){var f=this.files&&this.files[0];if(!f)return;f.text().then(function(t){$("mfIn").value=t;build();}).catch(function(e){msg("Could not read that file: "+e.message,false);});});
  var wrap=$("mfIn");
  wrap.addEventListener("dragover",function(e){e.preventDefault();});
  wrap.addEventListener("drop",function(e){e.preventDefault();var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)f.text().then(function(t){$("mfIn").value=t;build();});});
}
/* ---------- 3) EXPLAIN plan visualizer ---------- */
TOOLS.push(
__lt("sql-and-databases/explain-visualizer",{id:"explain-visualizer",cat:"SQL & Databases",name:"EXPLAIN Plan Visualizer (from EXPLAIN JSON)",desc:"Paste the JSON output of EXPLAIN (FORMAT JSON) — or EXPLAIN ANALYZE — and get the plan as a drawn tree with cost hotspots, instead of running the query anywhere: every operator with its share of total cost, the expensive nodes flagged, sequential scans on big tables, misestimated row counts, external-merge sorts and nested-loop blowups called out. Postgres JSON plans are read in full (costs, rows, widths, buffers and actual times where present); Snowflake EXPLAIN USING JSON is read as its Operations tree with partition pruning and bytes assigned; other engines' JSON gets the generic tree and cost ranking. The query itself is never executed — this reads the plan text you paste."},["noInput","hideTextUI","widget","extras"])
);
var EX_SAMPLE={Plan:{"Node Type":"Nested Loop","Total Cost":9821.44,"Plan Rows":4200,"Plan Width":68,"Actual Total Time":812.4,"Actual Rows":3980,"Plans":[
 {"Node Type":"Seq Scan","Relation Name":"orders","Total Cost":6120.10,"Plan Rows":1820000,"Plan Width":40,"Actual Total Time":402.2,"Actual Rows":1820000,"Filter":"(status = 'open')","Rows Removed by Filter":1210000},
 {"Node Type":"Index Scan","Relation Name":"customers","Index Name":"customers_pkey","Total Cost":8.44,"Plan Rows":1,"Plan Width":28,"Actual Total Time":0.19,"Actual Rows":1,"Plans":[
   {"Node Type":"Sort","Total Cost":210.5,"Plan Rows":3980,"Plan Width":28,"Actual Total Time":96.0,"Actual Rows":3980,"Sort Method":"external merge","Sort Space Used":18432,"Plans":[
     {"Node Type":"Seq Scan","Relation Name":"customers","Total Cost":180.2,"Plan Rows":64000,"Plan Width":28,"Actual Total Time":61.0,"Actual Rows":64000}]}]}]},
 "Planning Time":1.2,"Execution Time":818.9};
function exNum(v){var n=parseFloat(v);return isNaN(n)?null:n;}
function exNormalize(raw){
  var j;try{j=JSON.parse(raw);}catch(e){throw new Error("That is not valid JSON: "+e.message+" — this tool reads EXPLAIN (FORMAT JSON) output; text plans need the JSON format.");}
  if(Array.isArray(j)&&j.length&&j[0].Plan)j=j[0];
  /* Snowflake EXPLAIN USING JSON: {GlobalStats, Operations:[{id,parent,operation,...}]} */
  var sfOps=(j&&Array.isArray(j.Operations))?j.Operations:(Array.isArray(j)&&j.length&&j[0]&&j[0].operation!==undefined&&j[0].id!==undefined)?j:null;
  if(sfOps&&sfOps.length){
    var byId={},sfRoot=null;
    sfOps.forEach(function(op){
      var node={operation:op.operation||"Operation",objects:op.objects||null,
        partitionsAssigned:op.partitionsAssigned,partitionsTotal:op.partitionsTotal,
        bytesAssigned:op.bytesAssigned,estimatedRows:op.estimatedRows,expressions:op.expressions||null,children:[]};
      byId[op.id]=node;op._node=node;
    });
    sfOps.forEach(function(op){
      if(op.parent===null||op.parent===undefined||!byId[op.parent]){if(!sfRoot)sfRoot=op._node;else sfRoot.children.push(op._node);}
      else byId[op.parent].children.push(op._node);
    });
    return {root:sfRoot,engine:"snowflake",globalStats:j.GlobalStats||null};
  }
  if(j&&j.Plan)return {root:j.Plan,planning:j["Planning Time"],execution:j["Execution Time"],engine:"postgres"};
  if(j&&j["Node Type"])return {root:j,engine:"postgres"};
  /* generic: find the deepest object that looks like a plan node */
  function looks(o){return o&&typeof o==="object"&&("cost" in o||"Total Cost" in o||"operator" in o||"Node Type" in o||"operation" in o);}
  function find(o,d){if(!o||typeof o!=="object"||d>8)return null;if(looks(o))return o;var keys=Object.keys(o);for(var i=0;i<keys.length;i++){var r=find(o[keys[i]],d+1);if(r)return r;}return null;}
  var root=find(j,0);
  if(root)return {root:root,engine:"generic"};
  throw new Error("No plan node found in that JSON — expected a Postgres Plan object or a tree of operator objects with cost fields.");
}
function exKids(node){
  var out=[];
  ["Plans","children","Children","outputs","inputs"].forEach(function(k){if(Array.isArray(node[k]))node[k].forEach(function(c){if(c&&typeof c==="object")out.push(c);});});
  return out;
}
function exCost(node){var c=exNum(node["Total Cost"]);if(c===null)c=exNum(node.cost);if(c===null)c=exNum(node["total_cost"]);if(c===null&&node.bytesAssigned!==undefined)c=exNum(node.bytesAssigned);return c;}
function exLabel(node){
  var t=node["Node Type"]||node.operator||node.operation||node.name||"Node";
  var rel=node["Relation Name"]||node.relation||node["Object Name"]||node.object||(Array.isArray(node.objects)&&node.objects.length?node.objects.join(", "):"");
  return rel?t+" on "+rel:String(t);
}
function initExplainViz(){
  function msg(t,ok){var m=$("exMsg");m.textContent=t;m.className="msg "+(ok?"ok":"err");}
  function render(){
    var raw=($("exIn").value||"").trim();
    if(!raw){msg("Paste EXPLAIN JSON first, or load the sample.",false);return;}
    var plan;try{plan=exNormalize(raw);}catch(e){msg(e.message,false);return;}
    var root=plan.root,total=exCost(root);
    var flat=[],depthCapped=false;
    (function walkIter(){
      var stack=[{node:root,depth:0}];
      while(stack.length){
        var cur=stack.pop(),node=cur.node,depth=cur.depth;
        if(depth>200){depthCapped=true;continue;}
        var cost=exCost(node);
        var rows=exNum(node["Plan Rows"]);if(rows===null)rows=exNum(node.rows);if(rows===null)rows=exNum(node.estimatedRows);
        var loops=exNum(node["Actual Loops"]);if(loops===null||loops<1)loops=1;
        var arowsRaw=exNum(node["Actual Rows"]);
        var arows=arowsRaw===null?null:arowsRaw*loops;
        var childCost=0,hasChildCost=false;
        exKids(node).forEach(function(c){var cc=exCost(c);if(cc!==null){childCost+=cc;hasChildCost=true;}});
        var selfCost=cost===null?null:(hasChildCost?Math.max(0,cost-childCost):cost);
        flat.push({node:node,depth:depth,cost:cost,selfCost:selfCost,rows:rows,arows:arows,arowsRaw:arowsRaw,loops:loops,share:(total&&cost!==null)?cost/total*100:null,selfShare:(total&&selfCost!==null)?selfCost/total*100:null});
        var kids=exKids(node);
        for(var ki=kids.length-1;ki>=0;ki--)stack.push({node:kids[ki],depth:depth+1});
      }
    })();
    /* tree html */
    function heat(share){if(share===null)return "var(--ink-2,#7d6c57)";if(share>=40)return "#b3261e";if(share>=20)return "#c25e00";if(share>=10)return "#8a6d00";return "var(--teal,#0e7a5f)";}
    function treeHtml(node,depth){
      if(depth>60)return '<div style="margin:4px 0 4px '+(depth*22)+'px;padding:4px 8px">… deeper operators omitted from the drawn tree (listed by cost below)</div>';
      var cost=exCost(node);var share=(total&&cost!==null)?cost/total*100:null;
      var rows=exNum(node["Plan Rows"]);if(rows===null)rows=exNum(node.estimatedRows);var arows=exNum(node["Actual Rows"]);
      var h='<div style="margin:4px 0 4px '+(depth*22)+'px;border-left:3px solid '+heat(share)+';padding:4px 8px;background:var(--paper,#fffdf7);border-radius:0 8px 8px 0">'
        +'<b>'+esc(exLabel(node))+'</b>'
        +(cost!==null?' · cost '+cost.toLocaleString():'')
        +(share!==null?' · <span style="color:'+heat(share)+';font-weight:700">'+share.toFixed(1)+'% of total</span>':'')
        +(rows!==null?' · est. rows '+rows.toLocaleString():'')
        +(arows!==null?' · actual rows '+arows.toLocaleString():'')
        +(node["Actual Total Time"]!==undefined?' · '+node["Actual Total Time"]+' ms':'')
        +(node.partitionsTotal!==undefined?' · partitions '+(node.partitionsAssigned!==undefined?node.partitionsAssigned:"?")+"/"+node.partitionsTotal+" assigned":"")
        +(node.bytesAssigned!==undefined?' · bytes assigned '+Number(node.bytesAssigned).toLocaleString():'')
        +(node.Filter?' · <span>filter: '+esc(String(node.Filter))+'</span>':'')
        +(node["Sort Method"]?' · <span style="color:#b3261e;font-weight:700">sort: '+esc(String(node["Sort Method"]))+'</span>':'')
        +'</div>';
      exKids(node).forEach(function(c){h+=treeHtml(c,depth+1);});
      return h;
    }
    $("exTree").innerHTML=treeHtml(root,0);
    /* hotspots */
    var hot=[];
    flat.forEach(function(f){
      var n=f.node,t=exLabel(n);
      if(f.selfShare!==null&&f.selfShare>=25)hot.push("• "+t+" itself (excluding its children) takes "+f.selfShare.toFixed(1)+"% of the plan's total cost (self cost "+(f.selfCost!==null?f.selfCost.toLocaleString():"?")+" of "+(f.cost!==null?f.cost.toLocaleString():"?")+" including children). Start optimisation here — ancestors only look expensive because they contain it.");
      if(/seq scan/i.test(t)&&f.rows!==null&&f.rows>=100000)hot.push("• Sequential scan reading ~"+f.rows.toLocaleString()+" rows"+(n.Filter?" with a filter that discards "+(n["Rows Removed by Filter"]?Number(n["Rows Removed by Filter"]).toLocaleString()+" of them":""):"")+" — an index on the filtered/joined columns is the usual fix.");
      if(n["Sort Method"]&&/external/i.test(String(n["Sort Method"])))hot.push("• Sort spilled to disk ("+esc(String(n["Sort Method"]))+(n["Sort Space Used"]?", "+Number(n["Sort Space Used"]).toLocaleString()+" kB":"")+"). Raising work_mem for this query, or an index that returns rows pre-sorted, removes the spill.");
      if(f.rows!==null&&f.arows!==null&&f.rows>0&&f.arows>0){var ratio=Math.max(f.rows/f.arows,f.arows/f.rows);if(ratio>=10)hot.push("• Row estimate for "+t+" is off by ~"+Math.round(ratio)+"× (planned "+f.rows.toLocaleString()+", actual "+f.arows.toLocaleString()+"). Bad estimates pick bad joins — ANALYZE the table and check for correlated columns.");}
      if(n.partitionsTotal&&n.partitionsAssigned!==undefined&&n.partitionsAssigned/n.partitionsTotal>=0.5)hot.push("• "+t+" scans "+n.partitionsAssigned+" of "+n.partitionsTotal+" partitions — pruning is barely helping; check the filter against the clustering/partition key.");
      if(/nested loop/i.test(t)&&f.arows!==null&&f.arows>=100000)hot.push("• Nested Loop produced "+f.arows.toLocaleString()+" rows — at this size a hash or merge join is usually cheaper; the planner picked the loop because an estimate upstream is small.");
    });
    var byCost=flat.slice().sort(function(a,b){return (b.cost||0)-(a.cost||0);});
    var out=[];
    out.push("EXPLAIN PLAN — "+(plan.engine==="postgres"?"PostgreSQL":plan.engine==="snowflake"?"Snowflake (EXPLAIN USING JSON; cost share is by bytes assigned)":"generic JSON tree")+(total!==null?" · total cost "+total.toLocaleString():"")+(plan.execution!==undefined?" · execution "+plan.execution+" ms":"")+(plan.planning!==undefined?" · planning "+plan.planning+" ms":""));
    out.push(flat.length+" operator nodes.");
    out.push("","COST HOTSPOTS");
    out=out.concat(hot.length?hot:["• No hotspot tripped the thresholds (no node's own cost ≥25% of total, no big seq scan, no spill, no 10× misestimate). The plan's shape is healthy on the numbers pasted."]);
    if(depthCapped)out.push("• Plan nested deeper than 200 levels — the deepest operators were not walked; the tree above is truncated rather than crashing the tab.");
    out.push("","OPERATORS BY COST (most expensive first)");
    byCost.forEach(function(f){out.push("  "+"  ".repeat(f.depth)+exLabel(f.node)+" — cost "+(f.cost!==null?f.cost.toLocaleString():"?")+(f.share!==null?" ("+f.share.toFixed(1)+"%)":"")+(f.rows!==null?" · est rows "+f.rows.toLocaleString():"") +(f.arows!==null?" · actual "+f.arows.toLocaleString()+(f.loops>1?" ("+f.arowsRaw.toLocaleString()+" × "+f.loops+" loops)":""):"")+(f.node.partitionsTotal!==undefined?" · partitions "+(f.node.partitionsAssigned!==undefined?f.node.partitionsAssigned:"?")+"/"+f.node.partitionsTotal:"")+(f.node.bytesAssigned!==undefined?" · bytes "+Number(f.node.bytesAssigned).toLocaleString():""));});
    out.push("","Read honestly: costs are the planner's own estimates in its own units (Postgres cost is not money and not milliseconds). Shares of total cost are comparable inside this one plan; they are not comparable across queries. Nothing was executed to produce this view.");
    $("exOut").value=out.join("\n");
    msg("Plan drawn — "+flat.length+" operators"+(hot.length?", "+hot.length+" hotspot(s) flagged.":", no hotspots flagged."),true);
  }
  $("exRun").addEventListener("click",render);
  $("exSample").addEventListener("click",function(){$("exIn").value=JSON.stringify([EX_SAMPLE],null,2);render();});
}

/* ---------- 4) LaTeX via BusyTeX WASM (real TeX Live compile) ---------- */
TOOLS.push(
__lt("text/latex-busytex",{id:"latex-busytex",cat:"Text",name:"LaTeX Compiler (BusyTeX — Real TeX Live, ~130 MB)",desc:"Compile LaTeX to a real PDF with a genuine TeX Live engine — BusyTeX (XeTeX + BibTeX + dvipdfmx, WebAssembly build of the public BusyTeX project) running entirely in your tab. The honest cost, stated up front: the first compile downloads ~130 MB (the WASM engine plus the TeX Live package set) from the BusyTeX project's public hosting, once — your browser caches it, later compiles download nothing, and your document is compiled on your device, never uploaded to a typesetting server. Desktop recommended; the download and compile are heavy for a phone. For a light no-download preview, the LaTeX Editor (Live Preview) renders structure and maths via KaTeX instead."},["noInput","hideTextUI","widget","extras"])
);
function initBusyTex(){
  var BASE="https://busytex.github.io/dist/";
  var d={worker:null,compiling:false,pdfUrl:null};WIDGET.data.bt=d;
  function msg(t,ok){var m=$("btMsg");if(m){m.textContent=t;m.className="msg "+(ok?"ok":"err");}}
  function log(t){var l=$("btLog");if(!l)return;l.value+=(l.value?"\n":"")+t;l.scrollTop=l.scrollHeight;}
  WIDGET.stops.push(function(){if(d.worker){try{d.worker.terminate();}catch(e){}d.worker=null;}if(d.pdfUrl){URL.revokeObjectURL(d.pdfUrl);d.pdfUrl=null;}});
  function stop(){if(d.worker){try{d.worker.terminate();}catch(e){}d.worker=null;}d.compiling=false;msg("Engine stopped. The next compile restarts it (cached downloads are reused by the browser).",true);}
  $("btStop").addEventListener("click",stop);
  $("btRun").addEventListener("click",function(){
    if(d.compiling){msg("A compile is already running — Stop the engine to abandon it.",false);return;}
    var tex=($("btTex").value||"").trim();
    if(!tex){msg("Write a LaTeX document first.",false);return;}
    if(tex.indexOf("\\documentclass")<0){msg("The document has no \\documentclass — TeX will fail; add one and compile again.",false);return;}
    d.compiling=true;
    $("btLog").value="";
    msg("Starting BusyTeX… first use downloads ~130 MB (engine + TeX Live packages); later compiles reuse the browser cache.",true);
    log("Fetching the BusyTeX worker from "+BASE+" …");
    var texmfLocal=["./texmf","./.texmf"];
    var pkgAll=[BASE+"texlive-basic.js",BASE+"ubuntu-texlive-latex-recommended.js",BASE+"ubuntu-texlive-latex-extra.js",BASE+"ubuntu-texlive-science.js"];
    fetch(BASE+"busytex_worker.js").then(function(r){
      if(!r.ok)throw new Error("HTTP "+r.status+" fetching the worker");
      return r.text();
    }).then(function(wsrc){
      wsrc=wsrc.replace("busytex_pipeline.js",BASE+"busytex_pipeline.js");
      var wurl=URL.createObjectURL(new Blob([wsrc],{type:"text/javascript"}));
      var worker=new Worker(wurl);d.worker=worker;
      var inited=false,settled=false;
      var timer=setTimeout(function(){if(!settled){settled=true;d.compiling=false;msg("Timed out after 4 minutes — the ~130 MB download or the compile stalled. Check the connection and try again; the engine was stopped.",false);stop();}},240000);
      worker.onmessage=function(ev){
        var data=ev.data||{};
        if(data.print){if(data.print!=="\x1bc")log(String(data.print));return;}
        if(data.log){log(String(data.log));return;}
        if(data.exception){if(!settled){settled=true;clearTimeout(timer);d.compiling=false;msg("BusyTeX reported an error — see the log.",false);}log(String(data.exception));return;}
        if(data.initialized){
          log("Engine initialized: "+JSON.stringify(data.initialized));
          if(!inited){
            inited=true;
            var bibText=($("btBib").value||"").trim();
            var bibSel=($("btBibOn")&&$("btBibOn").value)||"auto";
            var useBib=bibSel==="on"||(bibSel==="auto"&&!!bibText);
            var files=[{path:"main.tex",contents:tex}];
            if(bibText)files.push({path:"main.bib",contents:bibText});
            msg("Engine ready — compiling (XeTeX runs two passes; this can take a minute on first use)…",true);
            worker.postMessage({files:files,main_tex_path:"main.tex",verbose:"info",bibtex:useBib,driver:($("btDriver")&&$("btDriver").value)||"xetex_bibtex8_dvipdfmx",data_packages_js:pkgAll});
          }
          return;
        }
        if(data.pdf){
          if(settled)return;settled=true;clearTimeout(timer);d.compiling=false;
          var pdfBytes=data.pdf instanceof Uint8Array?data.pdf:new Uint8Array(data.pdf);
          if(d.pdfUrl)URL.revokeObjectURL(d.pdfUrl);
          var blob=new Blob([pdfBytes],{type:"application/pdf"});
          d.pdfUrl=URL.createObjectURL(blob);
          $("btPrevWrap").hidden=false;$("btPrev").src=d.pdfUrl;
          dlBlob(blob,"document.pdf");
          msg("Compiled — the PDF is previewed above and staged for download ("+(blob.size/1024).toFixed(0)+" KB).",true);
          return;
        }
      };
      worker.onerror=function(e){if(!settled){settled=true;clearTimeout(timer);d.compiling=false;msg("The BusyTeX worker failed: "+(e.message||"unknown error")+" — if the engine download is blocked on this network, the compile cannot run here.",false);}};
      log("Worker created — initializing the engine (the big download happens now)…");
      worker.postMessage({busytex_js:BASE+"busytex.js",busytex_wasm:BASE+"busytex.wasm",busytex_pipeline_js:BASE+"busytex_pipeline.js",busytex_worker_js:BASE+"busytex_worker.js",texmf_local:texmfLocal,preload_data_packages_js:[pkgAll[0]],data_packages_js:pkgAll,preload:true});
    }).catch(function(e){
      d.compiling=false;
      msg("Could not start BusyTeX: "+e.message+". The engine is fetched from busytex.github.io — if that host is unreachable from this network, use the LaTeX Editor (Live Preview) and compile the downloaded .tex locally.",false);
      log("Start failed: "+e.message);
    });
  });
}
/* ================= BATCH 49 — AGENT SKILLS =================
   The data-engineering agent-skills pack (vaquarkhan/data-engineering-
   agent-skills, MIT) as a first-class category: every one of its 73
   workflow skills and 14 platform presets is a browsable entry here,
   grouped the way the repo itself groups them (skills-index.md), plus
   an Explorer that assembles an install bundle for the agent surface
   of your choice. Dec 2026 fix: entries no longer present repo paths
   or install commands — each entry IS the skill, presented in-hub
   (what it does, when to use it, workflow, checklist, and a button
   opening the hub tool it maps to). Install bundles are produced
   only by the Explorer below, as an export. Skill inventory and
   descriptions were fetched from the repo README + skills index on
   2026-12-09. */
var SK_REPO="https://github.com/vaquarkhan/data-engineering-agent-skills";
var SK_GROUPS=["Start Here","Define And Plan","Build And Model","Govern And Protect","Operate And Recover","Platform And Infrastructure"];
var SKILLS=[
["using-data-engineering-agent-skills","Start Here","The canonical entry skill: how to load the pack, pick the closest platform preset, and choose the safest next lifecycle command (/spec, /plan, /build, /validate, /review, /backfill, /ship)."],
["data-specification","Define And Plan","Define a data product before any code: contract, SLA, lineage, schema, retention and ownership — the /spec step of the lifecycle."],
["pipeline-planning-and-task-breakdown","Define And Plan","Turn a spec into small, atomic, verifiable tasks an agent can execute and prove — the /plan step of the lifecycle."],
["warehouse-and-schema-design","Define And Plan","Warehouse and schema design: modelling choices, grain, naming and layout decisions for analytical stores."],
["operational-datastore-selection-relational-and-nosql","Define And Plan","Choose between relational and NoSQL operational stores for a workload, with the trade-offs made explicit."],
["data-mesh-and-domain-oriented-design","Define And Plan","Domain-oriented data ownership and data-mesh design: domains, data products and federated governance."],
["data-lake-and-zone-architecture","Define And Plan","Data lake and zone architecture: landing, curated and published zones with promotion rules between them."],
["master-data-and-entity-resolution","Define And Plan","Master data management and entity resolution: golden records, matching rules and survivorship."],
["api-and-saas-ingestion-patterns","Build And Model","Ingest from APIs and SaaS sources: pagination, rate limits, auth, incremental extraction and replay."],
["file-and-partner-feed-ingestion","Build And Model","Partner file and SFTP ingestion: feed contracts, landing, validation, duplicate handling and replay-safe processing."],
["source-reliability-and-extraction-resilience","Build And Model","Make extraction resilient: retries, checkpoints, source drift and failure isolation for unreliable sources."],
["python-data-engineering-and-pipeline-packaging","Build And Model","Python pipeline engineering: packaging, structure and production hygiene for data jobs."],
["scala-data-engineering-on-jvm-runtimes","Build And Model","Scala data engineering on JVM runtimes: Spark and JVM job patterns, packaging and performance."],
["java-data-engineering-and-integration-services","Build And Model","Java for data integration: connectors, metadata services and integration components."],
["etl-elt-and-modernization-strategy","Build And Model","ETL vs ELT strategy and modernization sequencing: parity checks and retiring old paths safely."],
["enterprise-etl-and-data-integration-modernization","Build And Model","Modernize enterprise ETL estates (Informatica, Talend, DataStage, SSIS, Matillion): mapping discovery, parameterization and migration parity."],
["mainframe-modernization-and-data-offload","Build And Model","Mainframe modernization and data offload: source inventory, copybook mapping, batch windows, reconciliation and cutover controls."],
["dbt-and-analytics-engineering","Build And Model","dbt and analytics engineering: project structure, modelling discipline, tests and documentation."],
["cdc-and-incremental-loading","Build And Model","Change data capture and incremental loading patterns that stay idempotent and replay-safe."],
["debezium-and-kafka-connect-cdc","Build And Model","Debezium and Kafka Connect CDC: connector setup, outbox patterns and schema-registry compatibility."],
["apache-beam-unified-batch-and-stream","Build And Model","Apache Beam: one pipeline model for unified batch and streaming processing."],
["spark-and-distributed-processing","Build And Model","Spark and distributed processing: partitioning, shuffles, state and reliable job design."],
["spark-serverless-reliability-and-state-management","Build And Model","Serverless Spark reliability: state management, restarts and hardening for managed Spark offerings."],
["airflow-and-workflow-orchestration","Build And Model","Airflow and workflow orchestration: DAG design, scheduling semantics and operational discipline."],
["streaming-and-messaging-systems","Build And Model","Streaming and messaging systems: event backbones, delivery semantics, DLQs and event-time handling."],
["kafka-resilience-and-schema-evolution","Build And Model","Kafka resilience and schema evolution: replay safety, compatibility and failure containment."],
["lakehouse-table-format-engineering","Build And Model","Lakehouse table formats (Iceberg, Hudi, Delta): layout, compaction, evolution and maintenance."],
["delta-lake-and-medallion-architecture","Build And Model","Delta Lake and medallion architecture: bronze, silver and gold layers with promotion rules."],
["apache-hudi-lakehouse","Build And Model","Apache Hudi lakehouse patterns: upserts, incremental queries and table services."],
["duckdb-local-analytics-and-dev","Build And Model","DuckDB for local analytics and development: fast local proof paths before warehouse runs."],
["feature-store-and-ml-data-pipelines","Build And Model","Feature stores and ML data pipelines: online/offline parity and point-in-time correctness."],
["reverse-etl-and-operational-data-serving","Build And Model","Reverse ETL and operational data serving: pushing warehouse data back into operational systems safely."],
["notebook-to-production-hardening","Build And Model","Take a notebook to production: refactor, parameterize, test and schedule it as a real pipeline."],
["lineage-pii-and-governance","Govern And Protect","Lineage, PII handling and governance by default: know where data flows and what it carries."],
["data-security-compliance-and-regulated-data","Govern And Protect","Security and compliance for regulated data: PII, PCI and HIPAA controls, audit evidence and publish gates."],
["regional-data-compliance-and-sovereignty","Govern And Protect","Regional compliance and data sovereignty: GDPR, residency and jurisdiction overlays for Europe, USA, India, Saudi Arabia and more."],
["esg-and-sustainability-regulatory-reporting","Govern And Protect","ESG and sustainability reporting workflows: CSRD, ESRS and BRSR scope, methodology and assurance readiness."],
["lower-environment-data-masking-and-obfuscation","Govern And Protect","Mask and obfuscate data in lower environments: refresh boundaries, masking controls and retained usability."],
["schema-evolution-and-contract-migrations","Govern And Protect","Schema evolution and contract migrations: change schemas without breaking consumers."],
["privacy-retention-and-right-to-delete","Govern And Protect","Privacy, retention and right-to-delete: deletion workflows that propagate through the platform."],
["data-catalog-and-discovery","Govern And Protect","Data catalogs and discovery: making datasets findable, owned and understood."],
["glue-data-catalog-and-lake-formation-governance","Govern And Protect","AWS governance with Glue Data Catalog and Lake Formation: cataloguing, permissions and fine-grained access."],
["unity-catalog-and-lakehouse-governance","Govern And Protect","Databricks Unity Catalog governance for lakehouse estates: ownership, lineage and access control."],
["microsoft-purview-and-azure-data-governance","Govern And Protect","Azure data governance with Microsoft Purview: scanning, classification and lineage on Azure estates."],
["dataplex-and-bigquery-governance","Govern And Protect","GCP governance with Dataplex and BigQuery: catalog, quality and access patterns."],
["openmetadata-datahub-and-openlineage","Govern And Protect","OpenMetadata, DataHub and OpenLineage: open-source cataloguing and lineage instrumentation."],
["avro-protobuf-json-schema-registry","Govern And Protect","Avro, Protobuf and JSON Schema with a schema registry: compatibility rules and evolution discipline."],
["data-contract-testing-with-schema-registry","Govern And Protect","Contract testing backed by a schema registry: prove producer/consumer compatibility before publish."],
["great-expectations-deequ-and-cuallee","Govern And Protect","Data quality with Great Expectations, Deequ and Cuallee: expectation suites and constraint verification."],
["data-reconciliation-and-financial-controls","Govern And Protect","Reconciliation and financial controls: prove two datasets agree, with evidence a finance team accepts."],
["semantic-layer-and-metric-governance","Govern And Protect","Semantic layer and metric governance: one governed definition per metric, everywhere it is used."],
["data-sharing-and-publishing-contracts","Govern And Protect","Data sharing and publishing contracts: safe, explicit contracts for data leaving your boundary."],
["data-quality-and-contract-testing","Operate And Recover","Data quality and contract testing: quality checks and contract compliance as publish proof — core of /validate."],
["data-quality-platforms-and-rule-management","Operate And Recover","Data-quality platforms and rule management: rule ownership, severity and tool boundaries across GX, Soda, Deequ and friends."],
["data-resiliency-testing-and-failure-injection","Operate And Recover","Resiliency testing and failure injection: drills for restart, outage, replay, checkpoint recovery and backlog catch-up."],
["data-platform-disaster-recovery-and-business-continuity","Operate And Recover","Disaster recovery and business continuity for data platforms: recovery objectives, failover choices and drill readiness."],
["test-data-preparation-and-synthetic-data","Operate And Recover","Test data preparation and synthetic data: safe fixtures and masked data with realistic shape."],
["warehouse-performance-and-cost-optimization","Operate And Recover","Warehouse performance and cost optimization: find the spend, prove the saving, keep the SLA."],
["data-observability-and-sla-management","Operate And Recover","Data observability and SLA management: freshness, volume and quality signals with owners attached."],
["incident-triage-and-pipeline-recovery","Operate And Recover","Incident triage and pipeline recovery: contain, diagnose, recover and prove the fix."],
["orchestration-and-backfills","Operate And Recover","Orchestration and backfills: scheduling discipline plus backfill guardrails — explicit ranges, idempotency, evidence."],
["safe-backfill-and-replay-orchestration","Operate And Recover","Safe backfill and replay orchestration: replay history without corrupting the present — the /backfill core skill."],
["data-migration-and-platform-cutover","Operate And Recover","Data migration and platform cutover: dual-run, parity checks and a rollback path that actually exists."],
["mcp-data-observability-integration","Operate And Recover","MCP observability integration: wire data-platform signals into agent workflows via MCP servers."],
["terraform-and-data-platform-infrastructure","Platform And Infrastructure","Terraform for data platforms: environment boundaries, state discipline and reviewable infrastructure."],
["data-platform-ci-cd-and-release-management","Platform And Infrastructure","Data platform CI/CD and release management: progressive release, release gates and rollback — the /ship core skill."],
["trino-presto-federated-query","Platform And Infrastructure","Trino/Presto federated query: one SQL surface over lakes, warehouses and operational stores."],
["clickhouse-real-time-analytics","Platform And Infrastructure","ClickHouse for real-time analytics: table design, ingestion and query patterns for sub-second reads."],
["superset-and-metrics-serving","Platform And Infrastructure","Apache Superset and metrics serving: dashboards and governed metric delivery."],
["lakefs-and-data-versioning","Platform And Infrastructure","lakeFS and data versioning: git-like branches, commits and rollbacks for data lakes."],
["snowflake-native-pipelines-and-governance","Platform And Infrastructure","Snowflake-native pipelines and governance: Snowpipe, tasks, streams and Snowflake-side controls."],
["bigquery-and-dataform-platform-engineering","Platform And Infrastructure","BigQuery and Dataform platform engineering: warehouse-native transformation and governance on GCP."],
["data-platform-operating-model-and-service-ownership","Platform And Infrastructure","Platform operating model and service ownership: service catalog, golden paths and support boundaries."]
];
var SK_PRESETS=[
["aws-data-engineering","AWS data engineering preset: the AWS operating profile for the core skills — S3, Glue, Athena and Iceberg patterns."],
["azure-data-engineering","Azure data engineering preset: the Azure operating profile for the core skills."],
["gcp-data-engineering","GCP data engineering preset: the GCP operating profile — BigQuery, Dataflow and Pub/Sub patterns."],
["databricks-lakehouse-engineering","Databricks lakehouse engineering preset: Delta, Unity Catalog and Databricks job patterns."],
["alibaba-cloud-data-engineering","Alibaba Cloud data engineering preset: the Alibaba Cloud operating profile for the core skills."],
["snowflake-modern-data-platform","Snowflake modern data platform preset: warehouse-native pipelines and governance."],
["informatica-data-integration","Informatica data integration preset, for enterprise ETL estates."],
["talend-data-integration","Talend data integration preset, for enterprise ETL estates."],
["multi-cloud-hybrid-data-engineering","Multi-cloud and hybrid data engineering preset: one discipline across clouds and on-prem estates."],
["apache-spark-engineering","Apache Spark engineering preset: the Spark operating profile for the core skills."],
["apache-flink-stream-processing","Apache Flink stream processing preset."],
["apache-airflow-orchestration","Apache Airflow orchestration preset."],
["apache-kafka-streaming","Apache Kafka streaming preset."],
["apache-iceberg-lakehouse","Apache Iceberg lakehouse preset."]
];
var SK_LC_GROUP={"Start Here":"the whole lifecycle","Define And Plan":"/spec · /plan","Build And Model":"/build","Govern And Protect":"/validate · /review","Operate And Recover":"/validate · /review · /backfill","Platform And Infrastructure":"/ship"};
var SK_LC={"data-specification":"/spec","pipeline-planning-and-task-breakdown":"/plan","data-quality-and-contract-testing":"/validate","data-reconciliation-and-financial-controls":"/validate · /backfill","schema-evolution-and-contract-migrations":"/validate","data-resiliency-testing-and-failure-injection":"/validate","incident-triage-and-pipeline-recovery":"/review","data-observability-and-sla-management":"/review · /ship","safe-backfill-and-replay-orchestration":"/backfill","orchestration-and-backfills":"/backfill","data-migration-and-platform-cutover":"/backfill","data-platform-ci-cd-and-release-management":"/ship","data-sharing-and-publishing-contracts":"/ship"};
var SK_ACRO={dbt:"dbt",pii:"PII",esg:"ESG",mcp:"MCP",api:"API",saas:"SaaS",cdc:"CDC",etl:"ETL",elt:"ELT",ci:"CI",cd:"CD",sla:"SLA",aws:"AWS",gcp:"GCP",sql:"SQL",json:"JSON",jvm:"JVM",nosql:"NoSQL",ml:"ML"};
var SK_BRAND={kafka:"Kafka",spark:"Spark",flink:"Flink",airflow:"Airflow",trino:"Trino",presto:"Presto",clickhouse:"ClickHouse",duckdb:"DuckDB",lakefs:"lakeFS",hudi:"Hudi",beam:"Beam",debezium:"Debezium",snowflake:"Snowflake",bigquery:"BigQuery",dataform:"Dataform",dataplex:"Dataplex",purview:"Purview",openmetadata:"OpenMetadata",datahub:"DataHub",openlineage:"OpenLineage",deequ:"Deequ",cuallee:"Cuallee",superset:"Superset",terraform:"Terraform",python:"Python",scala:"Scala",java:"Java",avro:"Avro",protobuf:"Protobuf",glue:"Glue",unity:"Unity",microsoft:"Microsoft",azure:"Azure",databricks:"Databricks",informatica:"Informatica",talend:"Talend"};
function skName(slug){
  var out=slug.split("-").map(function(w,i){
    if(SK_ACRO[w])return SK_ACRO[w];
    if(SK_BRAND[w])return SK_BRAND[w];
    if(i>0&&(w==="and"||w==="or"||w==="of"||w==="for"||w==="to"||w==="on"||w==="in"))return w;
    return w.charAt(0).toUpperCase()+w.slice(1);
  }).join(" ");
  return out.replace("CI CD","CI/CD");
}
/* ---------- Skill pages (Dec 2026 fix) ----------
   Each skill entry IS the skill, presented in the hub: what it does,
   when to use it, the workflow, a done-checklist, the mistakes it
   prevents, and buttons (in the panel above) that open the hub tool
   the skill maps to. No repo paths, no git links, no install text —
   install bundles live only in the Explorer's export, where they
   belong. Content is generated per skill from its group workflow
   plus practice lines keyed to the skill's own subject, so a
   backfill skill reads differently from a masking skill. */
var SK_CREDIT="Skill adapted from the open-source data-engineering agent-skills collection (MIT), rewritten as a working in-hub skill page. To run the whole pack inside your own coding agent, assemble a bundle in the Agent Skills Explorer in this category.";
var SK_GROUP={
"Start Here":{when:"You are starting any non-trivial data task with an agent and want the right skills loaded, the right platform preset chosen, and the safest next step picked before any code appears.",
 steps:["State the outcome in one sentence: what data product changes, for whom, and how success will be proven.","Pick the closest platform preset (AWS, Snowflake, Databricks…) — presets adapt the vendor-neutral skills to your stack.","Choose the lifecycle stage you are actually in: /spec, /plan, /build, /validate, /review, /backfill or /ship.","Load only the skills for that stage — a long context of irrelevant skills makes agent output worse, not better.","Agree the evidence you will accept at the end (tests, reconciliation, a cost readout) before any build starts."],
 checks:["The outcome and its owner are written down","One platform preset is chosen and named","The current lifecycle stage is explicit","Only the skills for this stage are in play","The acceptance evidence is agreed up front"],
 mistakes:["Loading every skill at once and drowning the task in context","Skipping /spec and having the contract argument at review time instead","Letting the agent pick platform defaults silently"]},
"Define And Plan":{when:"Before any code exists: a new source, table, pipeline or platform choice needs its contract, grain, ownership and trade-offs decided while changing them is still cheap.",
 steps:["Write the contract first: schema, grain, SLA, freshness, retention and owner — before the pipeline that must honour it.","Name the consumers, and what breaks for each of them if this data is late, wrong or renamed.","Make the trade-offs explicit (cost vs latency, relational vs NoSQL, build vs buy) with the reason for the choice.","Break the work into small, atomic, verifiable tasks — each provable on its own.","Record the decisions and what would make you revisit them."],
 checks:["The contract covers schema, grain, SLA, retention and owner","Consumers and their breakage modes are listed","Alternatives considered are written down, with reasons","Tasks are small enough to verify one by one","Open questions are named, not buried"],
 mistakes:["Designing the pipeline and inventing the contract afterwards","Choosing a store or format because it is familiar, not because it fits","A plan whose tasks can only be verified all together at the end"]},
"Build And Model":{when:"You are building or changing ingestion, transformation or processing — and it has to survive retries, replays, late data and the next schema change, not just today's happy path.",
 steps:["Start from the contract and the plan; if either is missing, stop and write the smallest version of it.","Build the smallest safe slice end to end before widening it.","Make every load idempotent: the same input twice must produce the output once.","Handle the unhappy paths deliberately — retries with checkpoints, late and duplicate records, source drift.","Add the quality checks and tests alongside the code, not after it.","Leave the operator a note: how this job is rerun, backfilled and debugged at 2 a.m."],
 checks:["Re-running the job changes nothing (idempotency proven)","Late, duplicate and malformed records have a defined fate","Checkpoints let a failed run resume, not restart","Tests and quality checks ship with the code","A rerun / backfill note exists for the operator"],
 mistakes:["A pipeline that only works when run exactly once, in order","Retries that double-load because there is no checkpoint or dedupe key","Treating schema drift as a surprise instead of an expected input"]},
"Govern And Protect":{when:"Data is sensitive, shared, regulated or simply widely consumed — and you need lineage, access control, masking, retention and contract discipline in place before it spreads.",
 steps:["Classify the data first: what here is PII or regulated, and where does it flow — lineage before controls.","Apply least-privilege access, and masking in every environment below production.","Pin the contract: compatibility rules for schema changes, and who must approve a breaking one.","Set retention and deletion behaviour — including how a right-to-delete request propagates.","Decide the publish gate: what evidence (tests, reconciliation, approvals) a dataset needs before consumers may rely on it."],
 checks:["PII and regulated fields are identified and tagged","Lineage is recorded for sources and consumers","Lower environments hold masked data only","Retention and deletion paths are defined and tested","The publish gate and its evidence are explicit"],
 mistakes:["Masking production extracts by hand, differently every time","Schema changes shipped on the hope that consumers will cope","Governance written as policy that nobody wired into the pipeline"]},
"Operate And Recover":{when:"Something is late, wrong, failed or about to be replayed — or you are proving, before it happens, that the platform can take a failure and come back with evidence.",
 steps:["Contain first: stop the bad data spreading, then diagnose — in that order.","Work from signals: freshness, volume and quality checks say what is actually wrong; guesses don't.","Recover with the smallest safe replay: explicit range, idempotent load, checkpoints respected.","Prove the fix with reconciliation against the source or an independent total — 'it ran green' is not proof.","Write the incident down: cause, blast radius, the fix, and the check that now catches it earlier."],
 checks:["Bad data is contained before diagnosis begins","The recovery range is explicit and approved","The replay is idempotent and checkpoint-aware","Reconciliation evidence is attached to the incident","A new check or drill now covers this failure"],
 mistakes:["Re-running the whole history when a two-day replay would do","Declaring recovery on a green run with no reconciliation","Fixing the data and leaving the cause in place"]},
"Platform And Infrastructure":{when:"The work is the platform itself — infrastructure, CI/CD, query engines or serving layers — and it needs environment boundaries, reviewable changes and a rollback that actually exists.",
 steps:["Draw the environment boundary first: what is shared, what is isolated, and what state lives where.","Express the change as reviewable code (Terraform, CI config) — no console-only changes.","Ship progressively: smallest blast radius first, with the release gate's evidence defined in advance.","Keep the rollback path real: the previous version, the state implications, and who may pull the lever.","Hand over the operating model: owners, support boundaries and the golden path for the next team."],
 checks:["State and environment boundaries are explicit","Every change is code-reviewed; nothing is console-only","Release gates and their evidence are defined","Rollback is tested, not theoretical","Ownership and support boundaries are written down"],
 mistakes:["Infrastructure that exists only in one person's console history","A release whose rollback was never tried","Platform features shipped with no owner and no support boundary"]}
};
var SK_PRACTICE=[
["backfill","For any replay: fix the exact date range, the expected row counts per day, and the sign-off you will accept — before the first run starts.","Backfill range, expected counts and sign-off are written before running"],
["cdc","For change data capture: pin the snapshot strategy, the primary-key / dedupe rule and how deletes travel — before the first connector starts.","Delete handling and dedupe keys are proven on a replay"],
["debezium","For Debezium: decide the outbox vs direct pattern and the schema-registry compatibility mode before creating connectors.","Connector config and registry compatibility are recorded"],
["kafka","For Kafka: agree partition keys, retention and the replay story up front — repartitioning later is a migration, not a tweak.","Partitioning, retention and replay behaviour are documented"],
["spark","For Spark: size from the data, not the default — check partition counts, shuffle volume and skew on the biggest key before scaling the cluster.","Partitioning and skew were checked on real data volumes"],
["airflow","For Airflow: make DAGs idempotent per logical date, set catchup deliberately, and never let a task depend on wall-clock 'now'.","Catchup behaviour and logical-date idempotency are verified"],
["dbt","For dbt: keep staging models one-to-one with sources, push logic into intermediate models, and test every model's grain.","Model tests cover grain, uniqueness and relationships"],
["schema","For schema changes: classify the change (additive, compatible, breaking) and line up the consumer migration before the producer moves.","Compatibility class and consumer migration are agreed"],
["contract","For contracts: version the contract with the data, and test producer and consumer against the same version in CI.","The contract version is tested on both sides"],
["pii","For PII: trace it through lineage first — controls belong where PII actually flows, not where you assume it flows.","The PII trace covers sources, transforms and exports"],
["masking","For masking: keep masked data referentially intact — the same input must mask to the same value everywhere, or joins silently break.","Masked values stay joinable across tables"],
["cost","For cost: attribute spend to workloads before optimising — the biggest line item is rarely the one people guess.","Spend is attributed per workload, with a before / after readout"],
["incident","For incidents: keep a running timeline while you work — memory rewrites it afterwards; the timeline doesn't.","Timeline, blast radius and evidence are captured"],
["migration","For migrations and cutovers: dual-run old and new, reconcile them, and keep rollback open until parity holds for a full cycle.","Dual-run parity held for a full cycle before cutover"],
["terraform","For Terraform: one state per environment boundary, plan output reviewed like code, and no manual drift between applies.","The plan was reviewed and state boundaries are respected"],
["release","For releases: define the gate evidence (tests, reconciliation, approvals) before the release leaves, not at the gate.","Release-gate evidence exists and is linked"],
["observability","For observability: every signal needs an owner and an action — an alert nobody acts on is noise with a dashboard.","Each alert has an owner and a runbook action"],
["reconciliation","For reconciliation: compare against an independent total (the source system or finance), not the pipeline's own logs.","Reconciliation uses an independent source of truth"],
["synthetic","For test data: generate the awkward cases on purpose — leap days, DST gaps, max-length strings, apostrophes and emoji.","Edge cases are in the fixtures, not just happy paths"],
["lineage","For lineage: capture it from the pipeline or the manifest, not from a diagram someone drew last quarter.","Lineage comes from the system, not a hand-drawn diagram"],
["catalog","For catalogs: a dataset without an owner and a freshness signal is undiscoverable in practice, however good the search is.","Every published dataset has an owner and a freshness signal"],
["snowflake","For Snowflake: separate warehouses by workload, set auto-suspend aggressively, and grant through roles — never to users directly.","Workloads are isolated and grants go through roles"],
["bigquery","For BigQuery: partition and cluster by the filters dashboards actually use, and watch bytes billed per query, not just slot counts.","Partitioning matches the real query filters"],
["streaming","For streaming: decide delivery semantics (at-least-once plus dedupe beats pretending exactly-once) and where the dead-letter queue lives.","Delivery semantics and DLQ behaviour are explicit"],
["delta","For table formats: schedule compaction and snapshot expiry from day one — an unmaintained lakehouse table degrades silently.","Compaction, expiry and orphan cleanup are scheduled"],
["lakehouse","For table formats: schedule compaction and snapshot expiry from day one — an unmaintained lakehouse table degrades silently.","Compaction, expiry and orphan cleanup are scheduled"],
["api","For API ingestion: handle pagination, rate limits and auth expiry as first-class cases, and checkpoint so a replay resumes mid-feed.","Pagination, rate-limit and auth-expiry paths are tested"],
["python","For Python pipelines: package the job properly (pinned dependencies, config outside code) so it runs the same on a laptop and in production.","Dependencies are pinned and config is externalised"],
["retention","For retention and deletion: prove deletion propagates to backups, replicas and downstream marts — not just the landing table.","Deletion is proven across copies and downstream"],
["metric","For metrics: one governed definition, tested against a hand-computed total, before any dashboard is allowed to quote it.","The metric definition is verified against a hand-checked total"],
["duckdb","For DuckDB: prove the logic locally on a real sample, then run the identical SQL in the warehouse — dialect differences surface early that way.","The local proof used the same SQL as production"],
["regulated","For regulated data: collect audit evidence as the pipeline runs (who accessed what, which gate passed) — reconstructing it later rarely survives an audit.","Audit evidence is produced by the pipeline itself"]
];
var SK_LINK={
"using-data-engineering-agent-skills":[["agent-skills-explorer","Agent Skills Explorer & Bundle Builder"]],
"data-specification":[["odcs-contract","ODCS Data Contract Generator"],["data-contract","Data Contract Generator"]],
"warehouse-and-schema-design":[["er-diagrammer","ER Diagrammer"],["fact-designer","Star Schema / Fact Designer"]],
"api-and-saas-ingestion-patterns":[["api-pipeline","API Pipeline Builder"],["api-tester","API Tester"],["curl-to-code","cURL → Code Converter"]],
"file-and-partner-feed-ingestion":[["csv-studio","CSV Studio"],["parity-runner","Parity / Reconciliation Runner"]],
"source-reliability-and-extraction-resilience":[["api-tester","API Tester"]],
"python-data-engineering-and-pipeline-packaging":[["python-playground","Python Playground"]],
"dbt-and-analytics-engineering":[["dbt-model","dbt Model Generator"],["dbt-schema","dbt Schema.yml Generator"],["dbt-tests","dbt Tests Generator"]],
"cdc-and-incremental-loading":[["incremental-gen","Incremental Load / MERGE Generator"],["debezium-gen","Debezium CDC Generator"]],
"debezium-and-kafka-connect-cdc":[["debezium-gen","Debezium CDC Generator"],["kafka-config","Kafka Config Generator"]],
"spark-and-distributed-processing":[["spark-sizing","Spark Executor Sizing"],["spark-partition","Spark Partition Calculator"],["pyspark-template","PySpark Template"]],
"airflow-and-workflow-orchestration":[["airflow-dag","Airflow DAG Generator"],["airflow-validator","Airflow DAG Validator"],["cron","Cron Explainer & Next Runs"]],
"streaming-and-messaging-systems":[["streaming-gen","Streaming Skeleton Generator"],["kafka-topic","Kafka Topic Designer"]],
"kafka-resilience-and-schema-evolution":[["kafka-config","Kafka Config Generator"],["avro-schema","Avro Schema Tools"],["kafka-partitions","Kafka Partition Calculator"]],
"lakehouse-table-format-engineering":[["iceberg-maint","Iceberg / Delta Maintenance"],["iceberg-table","Iceberg Table Designer"],["partition-advisor","Partition & Clustering Advisor"]],
"delta-lake-and-medallion-architecture":[["iceberg-maint","Iceberg / Delta Maintenance"],["fact-designer","Star Schema / Fact Designer"]],
"duckdb-local-analytics-and-dev":[["sql-playground","SQL Playground"]],
"notebook-to-production-hardening":[["python-playground","Python Playground"]],
"lineage-pii-and-governance":[["dbt-lineage","dbt Lineage Diagrammer"],["sql-lineage","SQL Lineage Diagrammer"],["pii-scan-mask","PII Detector & Masking"]],
"data-security-compliance-and-regulated-data":[["pii-scan-mask","PII Detector & Masking"],["pii-classifier","PII Column Classifier"],["data-mask","Data Masking"]],
"lower-environment-data-masking-and-obfuscation":[["data-mask","Data Masking"]],
"schema-evolution-and-contract-migrations":[["schema-diff","Schema Diff & Migration Generator"],["odcs-contract","ODCS Data Contract Generator"]],
"privacy-retention-and-right-to-delete":[["data-mask","Data Masking"]],
"data-catalog-and-discovery":[["dbt-manifest-lineage","dbt Manifest Lineage"]],
"avro-protobuf-json-schema-registry":[["avro-schema","Avro Schema Tools"],["json-proto","JSON → Protobuf"],["json-schema","JSON Schema Generator"]],
"data-contract-testing-with-schema-registry":[["odcs-contract","ODCS Data Contract Generator"],["dq-rule-gen","DQ Rule Generator"]],
"great-expectations-deequ-and-cuallee":[["dq-rule-gen","DQ Rule Generator"],["dq-sql-gen","DQ SQL Generator"]],
"data-reconciliation-and-financial-controls":[["parity-runner","Parity / Reconciliation Runner"]],
"data-sharing-and-publishing-contracts":[["data-contract","Data Contract Generator"],["odcs-contract","ODCS Data Contract Generator"]],
"data-quality-and-contract-testing":[["dq-rule-gen","DQ Rule Generator"],["dq-sql-gen","DQ SQL Generator"]],
"data-quality-platforms-and-rule-management":[["dq-rule-gen","DQ Rule Generator"]],
"data-resiliency-testing-and-failure-injection":[["airflow-validator","Airflow DAG Validator"],["seeded-test-data","Seeded Test-Data Generator"]],
"test-data-preparation-and-synthetic-data":[["seeded-test-data","Seeded Test-Data Generator"],["mock-data","Mock Data Generator"]],
"warehouse-performance-and-cost-optimization":[["snowflake-cost","Snowflake Cost Calculator"],["file-cost-analysis","Warehouse Cost Analysis"],["cost-per-query","Cost per Query Estimator"]],
"data-observability-and-sla-management":[["freshness-sla","Freshness & SLA Calculator"]],
"incident-triage-and-pipeline-recovery":[["access-log-parser","Access Log Parser"],["json-log-filter","JSON Log Filter"]],
"orchestration-and-backfills":[["backfill-planner","Backfill Planner"],["cron","Cron Explainer & Next Runs"]],
"safe-backfill-and-replay-orchestration":[["backfill-planner","Backfill Planner"]],
"data-migration-and-platform-cutover":[["parity-runner","Parity / Reconciliation Runner"],["schema-diff","Schema Diff & Migration Generator"]],
"mcp-data-observability-integration":[["agent-skills-mcp-templates","MCP Config Templates"]],
"terraform-and-data-platform-infrastructure":[["terraform-gen","Terraform Generator"],["k8s-gen","Kubernetes YAML Generator"]],
"data-platform-ci-cd-and-release-management":[["gha-ci","GitHub Actions CI Generator"],["dbt-ci","dbt CI Pipeline Generator"]],
"snowflake-native-pipelines-and-governance":[["snowflake-rbac","Snowflake RBAC Generator"],["snowflake-cost","Snowflake Cost Calculator"]],
"bigquery-and-dataform-platform-engineering":[["cost-per-query","Cost per Query Estimator"]]
};
var SK_PRESET_STACK={"aws-data-engineering":"S3 · Glue · Athena · EMR · Step Functions · Lake Formation · Iceberg","azure-data-engineering":"ADLS Gen2 · Data Factory · Synapse · Databricks on Azure · Purview","gcp-data-engineering":"BigQuery · Dataflow · Pub/Sub · Dataplex · Cloud Composer","databricks-lakehouse-engineering":"Delta Lake · Unity Catalog · Workflows · dbt on Databricks","alibaba-cloud-data-engineering":"MaxCompute · DataWorks · Hologres · OSS","snowflake-modern-data-platform":"Snowpipe · Tasks · Streams · Dynamic Tables · role-based access","informatica-data-integration":"PowerCenter / IDMC mappings · parameter files · session workflows","talend-data-integration":"Talend jobs · contexts · TAC scheduling","multi-cloud-hybrid-data-engineering":"Portable patterns across AWS, Azure, GCP and on-prem estates","apache-spark-engineering":"Spark SQL · Structured Streaming · Delta / Iceberg tables","apache-flink-stream-processing":"Flink SQL · DataStream API · savepoints · Kafka sources and sinks","apache-airflow-orchestration":"DAGs · sensors · TaskFlow · backfill discipline","apache-kafka-streaming":"Topics · Schema Registry · Connect · ksqlDB","apache-iceberg-lakehouse":"Iceberg tables · REST catalog · compaction · snapshot expiry"};
var SK_PRESET_LINK={"aws-data-engineering":[["docker-stack","Data Stack Compose Builder"],["compose-gen","Docker Compose Generator"]],"azure-data-engineering":[["compose-gen","Docker Compose Generator"]],"gcp-data-engineering":[["cost-per-query","Cost per Query Estimator"]],"databricks-lakehouse-engineering":[["spark-sizing","Spark Executor Sizing"]],"snowflake-modern-data-platform":[["snowflake-cost","Snowflake Cost Calculator"],["snowflake-rbac","Snowflake RBAC Generator"]],"multi-cloud-hybrid-data-engineering":[["terraform-gen","Terraform Generator"]],"apache-spark-engineering":[["spark-sizing","Spark Executor Sizing"],["spark-partition","Spark Partition Calculator"]],"apache-flink-stream-processing":[["streaming-gen","Streaming Skeleton Generator"]],"apache-airflow-orchestration":[["airflow-dag","Airflow DAG Generator"],["cron","Cron Explainer & Next Runs"]],"apache-kafka-streaming":[["kafka-topic","Kafka Topic Designer"],["kafka-config","Kafka Config Generator"]],"apache-iceberg-lakehouse":[["iceberg-maint","Iceberg / Delta Maintenance"],["iceberg-table","Iceberg Table Designer"]]};
function skExtras(links){
  if(!links||!links.length)return '<div class="st-bar"><span class="st-note" style="margin:0">Work this skill with:</span><a class="act2" href="/tool/agent-skills-explorer" data-open-tool="agent-skills-explorer">Open the Agent Skills Explorer</a></div>';
  var h='<div class="st-bar"><span class="st-note" style="margin:0">Do it in this hub:</span>';
  links.forEach(function(l){h+='<a class="act2" href="/tool/'+l[0]+'" data-open-tool="'+l[0]+'">'+l[1]+'</a>';});
  return h+"</div>";
}
function skPractices(slug){
  var steps=[],checks=[];
  SK_PRACTICE.forEach(function(p){
    if(slug.indexOf(p[0])>=0&&steps.length<3){steps.push(p[1]);checks.push(p[2]);}
  });
  return {steps:steps,checks:checks};
}
function skPage(slug,group,desc){
  var g=SK_GROUP[group]||SK_GROUP["Build And Model"];
  var lc=SK_LC[slug]||SK_LC_GROUP[group]||"";
  var pr=skPractices(slug);
  var links=SK_LINK[slug]||[];
  var L=[skName(slug)+" — Agent Skill","Group: "+group+(lc?" · Lifecycle stage: "+lc:""),"","WHAT THIS SKILL DOES",desc,"","WHEN TO USE IT",g.when,"","THE WORKFLOW"];
  var steps=g.steps.concat(pr.steps);
  steps.forEach(function(s,i){L.push((i+1)+". "+s);});
  L.push("","CHECKLIST — BEFORE YOU CALL IT DONE");
  g.checks.concat(pr.checks).forEach(function(c){L.push("☐ "+c);});
  L.push("","MISTAKES THIS SKILL PREVENTS");
  g.mistakes.forEach(function(m){L.push("• "+m);});
  L.push("","DO IT IN THIS HUB");
  if(links.length)links.forEach(function(l){L.push("• "+l[1]+" — the button above this output opens it directly.");});
  else L.push("• No single generator covers this skill yet — combine it with a platform preset in the Agent Skills Explorer (button above), and use the checklist as your working page.");
  L.push("",SK_CREDIT);
  return L.join("\n");
}
function skPresetPage(slug,desc){
  var stack=SK_PRESET_STACK[slug]||"";
  var links=SK_PRESET_LINK[slug]||[];
  var L=[skName(slug)+" — Platform Preset","","WHAT A PRESET IS","The core skills in this category are vendor-neutral on purpose. A preset is the operating profile that adapts them to one stack: its services, its defaults and its failure modes — so the same backfill or governance skill produces Snowflake-shaped work on Snowflake and AWS-shaped work on AWS.","","WHAT THIS PRESET SETS",desc];
  if(stack)L.push("Stack focus: "+stack);
  L.push("","HOW THE CORE SKILLS CHANGE UNDER IT","• Ingestion skills land data in this stack's native staging and file formats first, warehouse second.","• Governance skills use this stack's catalog, roles and masking features instead of generic advice.","• Cost and performance skills watch this stack's billing unit (credits, slots, DBUs…) and its idle-spend traps.","• Recovery skills use this stack's replay and snapshot features before reaching for external tooling.","","CHECKLIST — BEFORE YOU CALL IT DONE","☐ The preset is named in the spec, so reviewers know which defaults apply","☐ Stack-native features were considered before external tooling","☐ Cost signals for this stack are visible to the team","☐ Skills that must stay portable (contracts, tests) were not hard-coded to this stack","","DO IT IN THIS HUB");
  if(links.length)links.forEach(function(l){L.push("• "+l[1]+" — the button above this output opens it directly.");});
  else L.push("• Pair this preset with the execution skills for your job in the Agent Skills Explorer (button above).");
  L.push("",SK_CREDIT);
  return L.join("\n");
}
SKILLS.forEach(function(s){
  TOOLS.push({id:"skill-"+s[0],cat:"Agent Skills",name:skName(s[0]),desc:s[2],noInput:true,
    extras:skExtras(SK_LINK[s[0]]),
    run:(function(sl,g,ds){return function(){return skPage(sl,g,ds);};})(s[0],s[1],s[2])});
});
SK_PRESETS.forEach(function(p){
  TOOLS.push({id:"preset-"+p[0],cat:"Agent Skills",name:skName(p[0])+" (Preset)",desc:p[1],noInput:true,
    extras:skExtras(SK_PRESET_LINK[p[0]]),
    run:(function(sl,ds){return function(){return skPresetPage(sl,ds);};})(p[0],p[1])});
});
TOOLS.push(
__lt("data-engineering/transfer-time",{id:"transfer-time",cat:"Data Engineering",name:"Data Transfer Time Calculator",desc:"How long a copy, migration or replication job actually takes: enter the data size — or rows × average row size — and the real link speed, allow for protocol overhead, and see the transfer time plus the same job priced across common bandwidths."},["sample","noInput","extras","run"]));
TOOLS.push(
__lt("agent-skills/agent-personas",{id:"agent-personas",cat:"Agent Skills",name:"Agent Personas — Review Lenses",desc:"The five specialist reviewer personas from the data-engineering agent-skills pack — architecture, analytics engineering, reliability, infrastructure, and security & compliance — and what each one is best used for in /review, /validate and /ship."},["noInput","run"]),
__lt("agent-skills/agent-skills-lifecycle",{id:"agent-skills-lifecycle",cat:"Agent Skills",name:"Agent Skill Lifecycle — /spec to /ship",desc:"The seven lifecycle commands the data-engineering agent-skills pack is organised around — /spec, /plan, /build, /validate, /review, /backfill, /ship — the principle behind each, and the skills each command loads."},["noInput","run"]),
__lt("agent-skills/agent-skills-starter-packs",{id:"agent-skills-starter-packs",cat:"Agent Skills",name:"Agent Skill Starter Packs",desc:"Thirteen ready-made skill combinations by problem area — AWS lakehouse, Databricks medallion, streaming reliability, regulated-data compliance, production reliability and more. Each pack pairs one platform preset with the skills that solve that problem; the Agent Skills Explorer loads the same combinations interactively."},["noInput","run"]),
__lt("agent-skills/agent-skills-mcp-templates",{id:"agent-skills-mcp-templates",cat:"Agent Skills",name:"MCP Config Templates (Agent Skills Pack)",desc:"MCP server starter configurations for the systems a data platform actually connects to — GitHub, Postgres, Snowflake, BigQuery, Databricks, dbt Cloud, Airflow, Kafka, Spark, Terraform, and Slack/Jira incident flows — what each one is for, and the setup cautions to honour before connecting anything live."},["noInput","run"]),
__lt("agent-skills/agent-skills-templates",{id:"agent-skills-templates",cat:"Agent Skills",name:"Agent Skill Templates — Contracts & Plans",desc:"Eight working templates, presented as documents you fill in: source, dataset and metric contracts, compliance controls, a backfill plan, a schema-change plan, release-gate evidence and an incident runbook — what each one captures and the fields that matter."},["noInput","run"])
);
var SK_BUNDLES={
"AWS Lakehouse":{preset:"aws-data-engineering",skills:["data-lake-and-zone-architecture","lakehouse-table-format-engineering","spark-and-distributed-processing","airflow-and-workflow-orchestration"]},
"API Ingestion":{preset:"",skills:["api-and-saas-ingestion-patterns","source-reliability-and-extraction-resilience","cdc-and-incremental-loading"]},
"Partner File Ingestion":{preset:"",skills:["file-and-partner-feed-ingestion","source-reliability-and-extraction-resilience","data-quality-and-contract-testing"]},
"Python Data Pipelines":{preset:"",skills:["python-data-engineering-and-pipeline-packaging","data-quality-and-contract-testing","data-platform-ci-cd-and-release-management"]},
"Databricks Medallion":{preset:"databricks-lakehouse-engineering",skills:["delta-lake-and-medallion-architecture","dbt-and-analytics-engineering","data-observability-and-sla-management"]},
"Streaming":{preset:"",skills:["streaming-and-messaging-systems","kafka-resilience-and-schema-evolution","orchestration-and-backfills","incident-triage-and-pipeline-recovery"]},
"Governance And Privacy":{preset:"",skills:["lineage-pii-and-governance","privacy-retention-and-right-to-delete","data-catalog-and-discovery","glue-data-catalog-and-lake-formation-governance","unity-catalog-and-lakehouse-governance","microsoft-purview-and-azure-data-governance","dataplex-and-bigquery-governance"]},
"Regulated Data And Compliance":{preset:"multi-cloud-hybrid-data-engineering",skills:["data-security-compliance-and-regulated-data","lineage-pii-and-governance","privacy-retention-and-right-to-delete","data-sharing-and-publishing-contracts"]},
"Open Source CDC":{preset:"apache-kafka-streaming",skills:["debezium-and-kafka-connect-cdc","avro-protobuf-json-schema-registry","data-contract-testing-with-schema-registry"]},
"Production Reliability And Failure Recovery":{preset:"",skills:["safe-backfill-and-replay-orchestration","spark-serverless-reliability-and-state-management","kafka-resilience-and-schema-evolution","mcp-data-observability-integration","data-reconciliation-and-financial-controls"]},
"Data Quality Operating Model":{preset:"",skills:["data-quality-platforms-and-rule-management","data-quality-and-contract-testing","great-expectations-deequ-and-cuallee"]},
"Local Development":{preset:"",skills:["duckdb-local-analytics-and-dev","warehouse-and-schema-design","data-quality-and-contract-testing"]}
};
TOOLS.push(
__lt("agent-skills/agent-skills-explorer",{id:"agent-skills-explorer",cat:"Agent Skills",name:"Agent Skills Explorer & Bundle Builder",desc:"Browse the whole data-engineering agent-skills pack — 73 workflow skills and 14 platform presets — filter by lifecycle stage, open any skill's full in-hub page from its own entry in this category, and, when you want the pack inside your own coding agent, select skills here (or start from a ready-made bundle) to assemble an install bundle for Claude, Cursor, Copilot, Gemini, Kiro, Windsurf, OpenCode or Codex."},["noInput","hideTextUI","widget","extras"])
);
function initSkillsExp(){
  var d={sel:{"using-data-engineering-agent-skills":1}};WIDGET.data.sk=d;
  var bundleSel=$("skBundle");
  Object.keys(SK_BUNDLES).forEach(function(k){var o=document.createElement("option");o.value=k;o.textContent=k;bundleSel.appendChild(o);});
  function msg(t,ok){var m=$("skMsg");if(m){m.textContent=t;m.className="msg "+(ok?"ok":"err");}}
  function visibleItems(){
    var q=(($("skSearch")&&$("skSearch").value)||"").toLowerCase();
    var g=(($("skGroup")&&$("skGroup").value)||"");
    var out=[];
    SKILLS.forEach(function(s){out.push({key:s[0],slug:s[0],name:skName(s[0]),group:s[1],desc:s[2],preset:false});});
    SK_PRESETS.forEach(function(p){out.push({key:"preset:"+p[0],slug:p[0],name:skName(p[0]),group:"Platform Presets",desc:p[1],preset:true});});
    return out.filter(function(it){
      if(g&&it.group!==g)return false;
      if(q&&(it.name.toLowerCase().indexOf(q)<0&&it.slug.indexOf(q)<0&&it.desc.toLowerCase().indexOf(q)<0))return false;
      return true;
    });
  }
  function renderList(){
    var items=visibleItems(),h="",lastGroup=null;
    items.forEach(function(it){
      if(it.group!==lastGroup){if(lastGroup!==null)h+='</div>';h+='<div class="sk-group">'+esc(it.group)+'</div><div class="sk-list">';lastGroup=it.group;}
      h+='<button type="button" class="sk-item" data-sk="'+esc(it.key)+'" aria-pressed="'+(d.sel[it.key]?"true":"false")+'">'+esc(it.name)+(it.preset?'<span class="sk-g">preset</span>':"")+'</button>';
    });
    if(lastGroup!==null)h+='</div>';
    $("skList").innerHTML=h||'<p class="st-note">No skills match that search.</p>';
    Array.prototype.forEach.call($("skList").querySelectorAll("[data-sk]"),function(b){
      b.addEventListener("click",function(){
        var k=b.getAttribute("data-sk");
        if(d.sel[k])delete d.sel[k];else d.sel[k]=1;
        b.setAttribute("aria-pressed",d.sel[k]?"true":"false");
        update();
      });
    });
  }
  function bundleText(){
    var surface=($("skSurface")&&$("skSurface").value)||"claude";
    var target=(($("skTarget")&&$("skTarget").value)||"/path/to/project").trim()||"/path/to/project";
    var sk=SKILLS.filter(function(s){return d.sel[s[0]];});
    var pr=SK_PRESETS.filter(function(p){return d.sel["preset:"+p[0]];});
    var SURF=[["claude","Claude"],["cursor","Cursor"],["copilot","Copilot"],["gemini","Gemini"],["kiro","Kiro"],["windsurf","Windsurf"],["opencode","OpenCode"],["codex","Codex"]];
    var surfName={claude:"Claude",cursor:"Cursor",copilot:"Copilot",gemini:"Gemini",kiro:"Kiro",windsurf:"Windsurf",opencode:"OpenCode",codex:"Codex"};
    var L=[];
    L.push("# Data Engineering Agent Skills — install bundle");
    L.push("Source: "+SK_REPO+" (MIT)");
    L.push("Assembled in Stackpile for exactly the "+(sk.length+pr.length)+" item(s) selected there — "+sk.length+" skill(s), "+pr.length+" preset(s). Nothing was uploaded; the install below runs on your own machine.");
    L.push("","## 1 · Get the toolkit","git clone "+SK_REPO+".git","cd data-engineering-agent-skills");
    if(surface==="all"){
      /* "All surfaces" means one real install command per surface —
         an earlier version emitted a single "--tool all" command,
         which no install script accepts. */
      L.push("","## 2 · Install — all surfaces (one command per surface)");
      SURF.forEach(function(sf){
        L.push("","### "+sf[1],"scripts/install.sh --tool "+sf[0]+" --target "+target,"Windows: pwsh scripts/install.ps1 --tool "+sf[0]+" --target "+target);
      });
    }else{
      L.push("","## 2 · Install for "+(surfName[surface]||surface),"scripts/install.sh --tool "+surface+" --target "+target,"Windows: pwsh scripts/install.ps1 --tool "+surface+" --target "+target);
    }
    L.push("","## 3 · Skills in this bundle ("+sk.length+" of "+SKILLS.length+")");
    if(!sk.length)L.push("(none — presets only)");
    sk.forEach(function(s){L.push("- "+skName(s[0])+" (`"+s[0]+"`)","  "+s[2]);});
    L.push("","## 4 · Platform presets in this bundle ("+pr.length+" of "+SK_PRESETS.length+")");
    if(!pr.length)L.push("(none — the core skills stay vendor-neutral until a preset adapts them)");
    pr.forEach(function(p){L.push("- "+skName(p[0])+" (preset, `"+p[0]+"`)","  "+p[1]);});
    L.push("","## 5 · Start here","Start with the Using Data Engineering Agent Skills skill, then run the lifecycle: /spec → /plan → /build → /validate → /review → /backfill → /ship. Every skill in this bundle also has a full in-hub page — workflow and checklist — in the Agent Skills category of Stackpile.");
    return L.join("\n");
  }
  function update(){
    var n=Object.keys(d.sel).length;
    /* An empty selection means an empty bundle box — Clear must leave
       nothing behind, not a boilerplate bundle for zero skills. */
    $("skOut").value=n?bundleText():"";
    /* Any earlier status line ("Selection cleared…", "Bundle loaded…")
       is stale the moment the selection or surface changes again; the
       handlers that set a message do so AFTER calling update(). */
    var mEl=$("skMsg");if(mEl){mEl.textContent="";mEl.className="msg";}
    $("skCount").textContent=n+" selected · "+SKILLS.length+" skills · "+SK_PRESETS.length+" presets in the pack";
  }
  $("skSearch").addEventListener("input",renderList);
  $("skGroup").addEventListener("change",renderList);
  $("skSurface").addEventListener("change",update);
  $("skTarget").addEventListener("input",update);
  bundleSel.addEventListener("change",function(){
    var b=SK_BUNDLES[bundleSel.value];if(!b)return;
    d.sel={};b.skills.forEach(function(s){d.sel[s]=1;});if(b.preset)d.sel["preset:"+b.preset]=1;
    renderList();update();msg("Bundle loaded: "+bundleSel.value+" — "+b.skills.length+" skills"+(b.preset?", 1 preset":"")+".",true);
  });
  $("skAll").addEventListener("click",function(){visibleItems().forEach(function(it){d.sel[it.key]=1;});renderList();update();msg("Selected everything currently shown — "+Object.keys(d.sel).length+" in the selection. Clear the search / group filter and Select all covers the whole pack.",true);});
  $("skNone").addEventListener("click",function(){d.sel={};bundleSel.value="";renderList();update();msg("Selection cleared — the bundle is empty. Tap skills to build a new one.",true);});
  $("skCopy").addEventListener("click",function(){
    var t=$("skOut").value;
    if(!t){msg("Nothing to copy yet — select at least one skill first.",false);return;}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){msg("Bundle copied.",true);},function(){msg("Copy was blocked by the browser — select the bundle text and copy it manually.",false);});
    else{$("skOut").select();msg("Bundle selected — copy it with Ctrl+C.",true);}
  });
  $("skDl").addEventListener("click",function(){
    var t=$("skOut").value;
    if(!t){msg("Nothing to download yet — select at least one skill first.",false);return;}
    dlBlob(new Blob([t],{type:"text/markdown"}),"agent-skills-bundle.md");
  });
  renderList();update();
}

(function(){
  /* ---------- Listing fix: re-render from the live registry ----------
     The formatter + P1 batches above pushed 27 tools into TOOLS from
     THIS script — but the boot sequence at the end of the previous
     script had already drawn the stat counters, the search/tool list
     and the Home sections (quick actions, Studios, Most used, Pile
     Deck) from the registry as it stood then, and had already applied
     the opening hash route. Those 27 tools therefore existed as code
     and direct links but never appeared in Home, category or
     search listings, and every count read 783 instead of 810.
     Every render reads the live TOOLS array at call time, so re-run
     the boot's own renders now that the registry is complete, and
     re-apply the opening route so a deep link to one of the late
     tools (e.g. /tool/er-diagrammer) lands on the tool, not Home. */
  if($("statTools"))$("statTools").textContent=TOOLS.length;
  if($("statTools2"))$("statTools2").textContent=TOOLS.length;
  if($("statTools3"))$("statTools3").textContent=TOOLS.length;
  if($("statTools4"))$("statTools4").textContent=TOOLS.length;
  if($("statTools5"))$("statTools5").textContent=TOOLS.length;
  if($("mTools"))$("mTools").textContent=TOOLS.length;
  if($("mCats"))$("mCats").textContent=toolCats().length;
  if($("mAi"))$("mAi").textContent=TOOLS.filter(function(t){return t.cat==="AI Tools";}).length;
  renderToolList();
  renderChrome();
  if(typeof CATVIEW!=="undefined"&&CATVIEW.cat&&typeof renderCatView==="function")renderCatView();
  if(typeof routeNeedsApply==="function"&&routeNeedsApply())applyRoute(false);
})();

//# sourceMappingURL=app-02.js.map

"use strict";
var TOOL_DOCS=window.TOOL_DOCS||{};

/* ---------- Images and Media basics ---------- */
TOOL_DOCS["image-compress"]={
 lead:"Shrink PNG, JPEG and WebP images in batches, either with a quality slider or by aiming at a target file size, and inspect the result with a before and after split view. Everything runs locally.",
 steps:["Drop images, paste with Ctrl+V or choose files. Try a demo photo works with nothing to upload.","Pick Mode: Quality slider, or Target file size (presets 20 KB to 1 MB).","Choose an output format (keep original, JPEG, PNG or WebP) and an optional max width (800, 1280, 1920, 2560 px).","Press Compress all, check the before and after split, then download per file or Download All ZIP."],
 tips:["Resize first: a smaller max width saves far more than lowering quality.","Use Target file size for upload forms that enforce a limit such as 100 KB."],
 traps:["EXIF metadata is stripped by default. The Keep EXIF option applies to JPEG only.","PNG is lossless, so a PNG will not shrink much from quality alone. Switch to WebP or JPEG, or reduce the width.","A very low target size may force visible blur on large photos."],
 cheat:[{t:"Choosing an output format",c:["Format","Best for","Transparency"],r:[["JPEG","Photos, smallest for camera images","No"],["WebP","Web photos and graphics, smaller than JPEG","Yes"],["PNG","Screenshots, logos, sharp edges","Yes"]]}],
 faq:[["Are my images uploaded?","No. The tool states that nothing leaves your device, and compression happens in the browser."],["Can I compress many files at once?","Yes. Add several images, press Compress all and download them together as a ZIP."]],
 related:["image-resize","image-convert","img-stripmeta","batch-image"],
 compare:[["Stackpile vs TinyPNG","vs-tinypng"],["Stackpile vs iLoveIMG","vs-iloveimg"]]
};

TOOL_DOCS["aspect"]={
 lead:"Reduce a width and height to its simplest aspect ratio and see the matching dimensions at common widths and heights, useful for video, dashboards and social creatives.",
 steps:["Enter Width and Height in pixels (the default is 1920 by 1080).","Press Run.","Read the reduced ratio, the decimal value and the scaled sizes."],
 tips:["Use the scaled list to get the height that keeps the ratio when you must hit a fixed width such as 1280."],
 traps:["Both fields are required. The ratio is computed from rounded whole pixel values.","Scaled dimensions are rounded, so a result can be off by a pixel from an exact ratio."],
 cheat:[{t:"Common ratios",c:["Ratio","Typical use","Example size"],r:[["16:9","HD video, YouTube, monitors","1920x1080"],["9:16","Stories, Reels, Shorts","1080x1920"],["4:3","Older video, iPad","1024x768"],["1:1","Square social posts","1080x1080"],["4:5","Instagram portrait feed","1080x1350"],["21:9","Ultrawide monitors, cinema","2560x1080"],["3:2","DSLR photos, 35 mm film","6000x4000"]]}],
 faq:[["Why is 1366x768 not a clean ratio?","It is close to 16:9 but not exact, so it reduces to 683:384. The decimal value shows how near it is to 1.778."]],
 related:["print-size","golden-ratio","viewport-units","ppi-calc"]
};

TOOL_DOCS["image-base64"]={
 lead:"Convert an image file into a Base64 data URL that you can paste into HTML, CSS or JSON.",
 steps:["Choose or drop an image.","Run the tool.","Copy the data URL and paste it into an img src, a CSS url() or a JSON field."],
 tips:["Keep inlined images small, such as icons under a few KB, so the page stays light.","Use SVG or WebP sources where you can to keep the string short."],
 traps:["Base64 makes the data about one third larger than the original file.","Inlined images cannot be cached separately by the browser, so large ones slow every page load."],
 cheat:[{t:"Where to use a data URL",c:["Context","Snippet"],r:[["HTML","<img src=\"data:image/png;base64,...\">"],["CSS","background:url(data:image/png;base64,...)"],["JSON","\"logo\":\"data:image/png;base64,...\""]]}],
 faq:[["Can I turn the string back into a picture?","Yes, use Base64 to Image."]],
 related:["base64-image","image-compress","svg-optimizer"]
};

TOOL_DOCS["image-convert"]={
 lead:"Convert an image between PNG, JPG and WebP in the browser. Pick the target format, or use the swap option to flip PNG to JPG and back.",
 steps:["Choose or drop an image.","Under Convert to, pick Swap format (PNG to JPG), PNG, JPG or WebP.","Run the tool and download the converted file."],
 tips:["Use WebP for web delivery when your audience's browsers support it.","Convert a screenshot to PNG, a photo to JPG."],
 traps:["JPG has no transparency, so transparent areas in a PNG are flattened to a solid background.","Converting JPG to PNG does not restore detail already lost, it only makes the file larger."],
 cheat:[{t:"Format comparison",c:["Format","Compression","Transparency"],r:[["PNG","Lossless","Yes"],["JPG","Lossy","No"],["WebP","Lossy or lossless","Yes"]]}],
 faq:[["Is there a watermark or upload?","No. The description states conversion happens in the browser with no upload and no watermark."]],
 related:["image-compress","image-resize","image-to-bmp","svg-png"],
 compare:[["Stackpile vs CloudConvert","vs-cloudconvert"]]
};

TOOL_DOCS["video-studio"]={
 lead:"A visual video workbench: scrub and frame-step, set trim handles, draw a crop on the picture, then export a WebM, a GIF89a or PNG snapshots and contact sheets, all inside the browser.",
 steps:["Drop a video file or press Generate Sample Video to try it.","Play, step with -1f and +1f, and drag the trim handles to set the segment.","Draw the crop on the picture or pick a preset (16:9, 9:16, 1:1, 4:5, 4:3).","Choose an export mode: trimmed WebM, GIF, or snapshots and contact sheet, then export."],
 tips:["Trim before exporting a GIF, since short clips keep the GIF small.","Use the 9:16 preset for vertical Shorts and Reels."],
 traps:["Which video files open depends on the codecs your browser can decode.","The WebM export is re-encoded by the browser, so quality and speed depend on your device.","GIF is limited to 256 colours, so photographic footage looks banded."],
 cheat:[{t:"Export modes",c:["Output","Use it for"],r:[["WebM","Trimmed, cropped, compressed video"],["GIF89a","Short silent loops for chat and docs"],["PNG snapshot","A single frame"],["Contact sheet","An overview grid of frames"]]},{t:"Crop presets",c:["Preset","Typical platform"],r:[["16:9","YouTube, presentations"],["9:16","Shorts, Reels, TikTok"],["1:1","Square feed posts"],["4:5","Instagram portrait"],["4:3","Classic video"]]}],
 faq:[["Is the video uploaded?","No. The tool is described as working entirely in this browser."]],
 related:["video-trim","video-gif","video-compress","video-crop","video-frame"]
};

TOOL_DOCS["audio-studio"]={
 lead:"An audio workbench with an interactive waveform, draggable trim handles and a live playhead. Preview volume, speed, fades, normalise and reverse in real time, then export a 16-bit WAV.",
 steps:["Drop an audio file (MP3, WAV, M4A, OGG, FLAC) or press Load Sample Synth Audio.","Drag the trim handles on the waveform to select the part you want.","Adjust volume, speed, fade in and out, normalise or reverse, and use one-click silence trimming.","Use undo and redo as needed, then export the WAV."],
 tips:["Normalise after trimming so the level matches the kept part.","Use the real-time preview before exporting to avoid redoing edits."],
 traps:["Only formats your browser can decode will load.","Export is 16-bit WAV, which is larger than MP3, so long recordings produce big files."],
 cheat:[{t:"WAV size for 16-bit audio",c:["Sample rate","Channels","Size per minute"],r:[["44100 Hz","Stereo","about 10.1 MB"],["44100 Hz","Mono","about 5.3 MB"],["48000 Hz","Stereo","about 11.0 MB"],["22050 Hz","Mono","about 2.6 MB"]]}],
 faq:[["Is the audio uploaded?","No. The tool states audio is processed on this device."]],
 related:["audio-trim","audio-normalize","audio-silence","audio-towav","audio-size"]
};

TOOL_DOCS["tts"]={
 lead:"Read text aloud with your device's built-in speech voice. It needs no download and nothing is uploaded, but it is a plain browser voice, not a neural model.",
 steps:["Type or paste text, or keep the sample.","Press Run to start speaking.","Use your device volume controls to adjust loudness."],
 tips:["For more natural voices use Kokoro Neural Text to Speech, which runs a model on your device."],
 traps:["Only the first 600 characters are spoken.","Voice quality and available voices depend on your operating system and browser.","If the browser has no speech synthesis, the tool only reports an estimated spoken length."],
 cheat:[{t:"Spoken length estimate",c:["Words","Approx minutes at 150 wpm"],r:[["150","1"],["750","5"],["1500","10"],["4500","30"]]}],
 faq:[["Can I save the audio?","This tool only plays through the device. It does not produce a file."]],
 related:["kokoro-tts","tone-generator","voice-recorder"]
};

TOOL_DOCS["gradient"]={
 lead:"Build linear, radial or conic CSS gradients with up to three colour stops, set positions and an angle, and copy the CSS, Tailwind value or SVG data URI from the output box.",
 steps:["Pick a preset or choose a Type: Linear, Radial or Conic.","Set the angle (for linear and conic) and the stop colours and positions.","Watch the live preview redraw.","Copy the CSS, Tailwind value or SVG data URI from the output."],
 tips:["Add a third stop for richer blends rather than picking harsh endpoints.","Leave positions blank to let the browser space the stops evenly."],
 traps:["The angle applies to linear and conic only. Radial is a circle.","A gradient between very different hues can pass through muddy greys, so add a middle stop."],
 cheat:[{t:"Linear gradient angles",c:["Angle","Direction"],r:[["0deg","Bottom to top"],["90deg","Left to right"],["180deg","Top to bottom"],["270deg","Right to left"],["45deg","Bottom-left to top-right"]]},{t:"Gradient functions",c:["Function","Syntax"],r:[["linear-gradient","linear-gradient(90deg, #f00, #00f)"],["radial-gradient","radial-gradient(circle, #f00, #00f)"],["conic-gradient","conic-gradient(from 0deg, #f00, #00f)"]]}],
 faq:[["Does it export SVG?","Yes, an SVG data URI is produced alongside the CSS and Tailwind value."]],
 related:["css-bg-gen","color-full","color-picker","glass-css","wallpaper-gen"]
};

TOOL_DOCS["image-resize"]={
 lead:"Resize an image in pixels, centimetres, millimetres or inches at a chosen DPI. Aspect lock fits the photo inside the box without stretching, and the output can be PNG, JPG or WebP.",
 steps:["Choose or drop an image.","Enter Width and Height, choose the Unit and DPI. Leave Height blank for auto.","Keep aspect ratio checked unless a form needs an exact width and height.","Pick the output format and run."],
 tips:["Use 300 DPI when sizing for print and 96 for screen.","Leave Don't enlarge past the original ticked to avoid blurry upscales."],
 traps:["With the aspect lock on, the image is fitted inside the box, so one side may be smaller than you typed.","Physical units only change the pixel count through DPI. The file itself is just pixels.","JPG output has no transparency."],
 cheat:[{t:"Pixels at 300 DPI",c:["Paper size","Pixels"],r:[["A4 (210x297 mm)","2480x3508"],["A5 (148x210 mm)","1748x2480"],["Letter (8.5x11 in)","2550x3300"],["4x6 in photo","1200x1800"]]},{t:"Unit conversion",c:["From","To"],r:[["1 inch","25.4 mm"],["1 cm","10 mm"],["pixels","inches x DPI"]]}],
 faq:[["Why did my height differ from what I typed?","The aspect lock fits the image inside the box without stretching. Turn it off for exact dimensions."]],
 related:["print-size","image-compress","img-crop","image-cropsquare","batch-image"]
};

TOOL_DOCS["image-grayscale"]={
 lead:"Convert a colour photo to black and white in the browser, handy for document scans, print previews and thumbnails.",
 steps:["Choose or drop an image.","Run the tool.","Download the greyscale result."],
 tips:["Greyscale documents often compress smaller before you send them."],
 traps:["Conversion is not reversible, so keep the original colour file.","Colours of similar brightness can look identical once colour is removed."],
 cheat:[{t:"Common luminance weights",c:["Standard","Red","Green","Blue"],r:[["Rec. 601","0.299","0.587","0.114"],["Rec. 709","0.2126","0.7152","0.0722"]]}],
 faq:[["Is my image uploaded?","No, the conversion runs locally in the browser."]],
 related:["image-invert","img-effects","image-compress","img-cbsim"]
};

TOOL_DOCS["image-rotate"]={
 lead:"Rotate an image 90 degrees clockwise to fix sideways phone photos and scanned pages, processed locally.",
 steps:["Choose or drop an image.","Run the tool.","Download the rotated image."],
 tips:["Run it three times in a row, on each result, for a 90 degree counter-clockwise turn."],
 traps:["Each run turns the image exactly 90 degrees clockwise. There is no free-angle option.","Width and height swap, so check the new dimensions."],
 cheat:[{t:"Clockwise turns needed",c:["Wanted rotation","Runs"],r:[["90 degrees clockwise","1"],["180 degrees","2"],["90 degrees counter-clockwise","3"]]}],
 faq:[["Can I rotate many files?","Use Batch Rotate, Flip and Crop for several images."]],
 related:["image-flip","batch-transform","img-crop","video-rotate"]
};

TOOL_DOCS["image-flip"]={
 lead:"Mirror an image horizontally, useful for correcting selfies and preparing design mockups.",
 steps:["Choose or drop an image.","Run the tool.","Download the mirrored image."],
 tips:["Check any text in the picture afterwards, since a mirrored image reverses it."],
 traps:["Only a horizontal mirror is offered here. For vertical flips use Batch Rotate, Flip and Crop.","Flipping a photo with writing makes the writing read backwards."],
 cheat:[{t:"Rotate versus flip",c:["Operation","Effect"],r:[["Flip horizontal","Left and right swap"],["Flip vertical","Top and bottom swap"],["Rotate 90","Turns the image, swaps width and height"]]}],
 faq:[["Is the file quality reduced?","The image is re-encoded in the browser, so a lossy format may be re-compressed slightly."]],
 related:["image-rotate","batch-transform","video-rotate"]
};

/* ---------- Design and subtitle utilities ---------- */
TOOL_DOCS["radius-gen"]={
 lead:"Set each corner radius separately and get the border-radius CSS plus a Tailwind arbitrary value, for cards, avatars and blob-like panels.",
 steps:["Enter pixel values for Top-left, Top-right, Bottom-right and Bottom-left (each starts at 16).","Press Run.","Copy the border-radius line or the Tailwind class."],
 tips:["Give opposite corners different values for a leaf or speech-bubble shape.","A radius of at least half the box size on a square gives a circle."],
 traps:["Values are output in px. If you need percentages or rem, edit the copied CSS.","The order is clockwise from top-left, which differs from how people often list sides."],
 cheat:[{t:"border-radius shorthand",c:["Values","Meaning"],r:[["8px","All four corners"],["8px 0","Top-left and bottom-right 8px, others 0"],["8px 4px 8px 4px","TL, TR, BR, BL"],["50%","Circle on a square, ellipse otherwise"],["9999px","Pill shape"]]}],
 faq:[["Why does the output use px only?","The tool reads four numeric fields and appends px. Change the unit by hand after copying if needed."]],
 related:["blob-css","css-border-gen","clip-path-gen","button-css"]
};

TOOL_DOCS["srt-shift"]={
 lead:"Shift every timestamp in an SRT subtitle file by a number of seconds, forward or backward, to fix sync on recordings and lectures.",
 steps:["Paste the SRT text.","Enter Shift by (seconds). Use a negative number to move subtitles earlier; decimals like 0.5 are allowed.","Press Run and copy the shifted SRT."],
 tips:["Check a cue near the end as well. If the drift grows, a constant shift will not fully fix it."],
 traps:["Times that would go below zero are clamped to 00:00:00,000.","Only timestamps in the HH:MM:SS,mmm form are changed. Pasting WebVTT, which uses dots, will not shift."],
 cheat:[{t:"SRT format",c:["Part","Example"],r:[["Cue number","1"],["Timing line","00:00:01,000 --> 00:00:03,500"],["Text","Hello and welcome."],["Separator","One blank line between cues"]]}],
 faq:[["What if my file is VTT?","Convert it with the SRT to VTT converter first, then shift."]],
 related:["srt-vtt","srt-cps","srt-generator","podcast-chapters"]
};

TOOL_DOCS["print-size"]={
 lead:"Enter an image's pixel width and height to see its physical print size at 300, 150 and 72 DPI, with a reminder of the pixels needed for an A4 sheet.",
 steps:["Type width | height in pixels, for example 3000 | 2000.","Press Run.","Read the size in centimetres at each DPI."],
 tips:["300 DPI is the usual target for close-viewing prints, 150 DPI is acceptable for posters."],
 traps:["Use the pipe character between the two numbers, or the tool reports an input error.","The size is calculated from pixels only. Existing DPI metadata in the file is ignored."],
 cheat:[{t:"Pixels needed at 300 DPI",c:["Sheet","Size","Pixels"],r:[["A3","297x420 mm","3508x4961"],["A4","210x297 mm","2480x3508"],["A5","148x210 mm","1748x2480"],["Letter","8.5x11 in","2550x3300"],["4x6 in","102x152 mm","1200x1800"]]},{t:"Formula",c:["Goal","Formula"],r:[["Size in cm","pixels / DPI x 2.54"],["Pixels needed","inches x DPI"]]}],
 faq:[["Does this resize my image?","No. It only calculates. Use Image Resizer to produce the resized file."]],
 related:["image-resize","aspect","ppi-calc","passport-photo"]
};

TOOL_DOCS["svg-optimizer"]={
 lead:"A basic SVG clean-up that removes comments, the XML declaration, metadata blocks and extra whitespace, then reports the before and after byte count.",
 steps:["Paste your SVG markup.","Press Run.","Copy the result and compare the sizes shown at the bottom."],
 tips:["Open the optimised SVG next to the original before shipping it.","Remove the editor's export clutter at the source when you can."],
 traps:["This is a basic text pass. It does not simplify paths, merge shapes or remove unused definitions.","Collapsing whitespace can affect text inside SVG text elements if spacing matters."],
 cheat:[{t:"What gets removed",c:["Item","Example"],r:[["Comments","<!-- icon -->"],["XML declaration","<?xml version=\"1.0\"?>"],["Metadata block","<metadata>...</metadata>"],["Whitespace","Runs of spaces and newlines between tags"]]}],
 faq:[["Is the picture unchanged?","It should be, but always preview the output. The tool itself says so."]],
 related:["svg-viewer","svg-png","favicon-svg","svg-pattern"]
};

TOOL_DOCS["audio-size"]={
 lead:"Estimate an audio file size from its duration and bitrate, for podcasts, voice notes and call recordings.",
 steps:["Enter Duration in minutes.","Enter Bitrate in kbps.","Press Run to see the estimate in MB and GB."],
 tips:["Use the same bitrate you set in your encoder. Variable bitrate files will differ slightly."],
 traps:["The result is size = kbps x 1000 / 8 x seconds. Container overhead and tags are not included.","MB here means one million bytes, which is how file managers often differ from MiB."],
 cheat:[{t:"Typical bitrates",c:["Bitrate","Use"],r:[["64 kbps","Speech, voice notes"],["128 kbps","Good music, MP3 default"],["192 kbps","High quality"],["320 kbps","Maximum MP3"],["1411 kbps","CD-quality WAV, 44.1 kHz 16-bit stereo"]]},{t:"Size of one hour",c:["Bitrate","Size"],r:[["64 kbps","about 28.8 MB"],["128 kbps","about 57.6 MB"],["320 kbps","about 144 MB"]]}],
 faq:[["Why is my real file different?","Variable bitrate encoding, metadata and silence handling change the real size."]],
 related:["video-size","audio-tempo","audio-towav","audio-studio"]
};

TOOL_DOCS["video-size"]={
 lead:"Estimate a video file size from duration and total bitrate (video plus audio), for planning exports, uploads and storage.",
 steps:["Enter Duration in minutes.","Enter the Total bitrate in Mbps.","Press Run to see the size in MB or GB."],
 tips:["Add the audio bitrate to the video bitrate to get the total."],
 traps:["Bits are divided by 8 to get bytes. Mbps is megabits, not megabytes, per second.","Real files vary with variable bitrate and container overhead."],
 cheat:[{t:"Reference bitrates for YouTube uploads (from the tool)",c:["Resolution","Approx bitrate"],r:[["720p","5 Mbps"],["1080p","8 to 12 Mbps"],["4K","35 to 45 Mbps"]]},{t:"Size of 10 minutes",c:["Bitrate","Size"],r:[["5 Mbps","375 MB"],["8 Mbps","600 MB"],["40 Mbps","3 GB"]]}],
 faq:[["Which bitrate should I enter?","Use the combined video and audio bitrate your editor or encoder reports."]],
 related:["audio-size","video-compress","video-convert","aspect"]
};

TOOL_DOCS["srt-vtt"]={
 lead:"Convert subtitles between SRT and WebVTT. Commas in timestamps become dots, and the WEBVTT header is added or removed for you.",
 steps:["Paste your subtitles.","For SRT to VTT leave the box unticked. For VTT to SRT tick Input is VTT.","Press Run and copy the result."],
 tips:["Run the converted file through the readability checker if it is for a player with strict timing."],
 traps:["Conversion changes timestamps and the header only. VTT styling, cue settings and notes are not translated.","Choosing the wrong direction leaves timestamps in the wrong format."],
 cheat:[{t:"SRT versus WebVTT",c:["Feature","SRT","WebVTT"],r:[["Header","None","WEBVTT line first"],["Millisecond separator","Comma","Dot"],["Cue numbers","Required","Optional"],["Styling","None","Supported"]]}],
 faq:[["Why does a player reject my VTT?","The first line must be WEBVTT. The converter adds it for SRT input."]],
 related:["srt-shift","srt-cps","srt-generator"]
};

TOOL_DOCS["podcast-chapters"]={
 lead:"Turn lines in the form mm:ss Title into clean show-notes chapters with HH:MM:SS timestamps.",
 steps:["Paste one chapter per line, such as 3:24 The cost problem.","Press Run.","Copy the formatted list into your show notes."],
 tips:["Start the list with 0:00 because many platforms require a chapter at zero."],
 traps:["Lines that do not start with a timestamp are passed through unchanged.","The tool formats text only. It does not check that times are in order or within the episode length."],
 cheat:[{t:"Accepted input",c:["You type","Output starts with"],r:[["0:00 Intro","00:00:00"],["3:24 Topic","00:03:24"],["1:02:15 Topic","01:02:15"]]}],
 faq:[["Does it write chapter metadata into the audio file?","No. It produces text for show notes."]],
 related:["srt-generator","audio-inspect","audio-trim"]
};

TOOL_DOCS["token-counter"]={
 lead:"Estimate the token count and input cost of a prompt using a simple heuristic. It runs in the page and is an estimate, not a real tokenizer.",
 steps:["Paste your prompt.","Set the price per 1M input tokens (default 3 dollars).","Press Run to see characters, words, estimated tokens and cost."],
 tips:["Use it for budgeting and rough checks, then confirm with the model provider's own tokenizer."],
 traps:["The estimate averages characters divided by 4 with words times 1.33, so code, JSON and non-English text can be well off.","Only input cost is calculated, not output tokens."],
 cheat:[{t:"Rules of thumb for English",c:["Rule","Value"],r:[["Characters per token","about 4"],["Tokens per word","about 1.33"],["Words per token","about 0.75"],["Cost","tokens / 1,000,000 x price"]]}],
 faq:[["Is my text sent anywhere?","The calculation is local JavaScript with no model, so no network call is needed."]],
 related:["ai-summarize","ai-chat","ai-code"]
};

TOOL_DOCS["image-palette"]={
 lead:"Extract the dominant colours from an image as HEX codes, to build brand or dashboard palettes from a screenshot or photo.",
 steps:["Choose or drop an image.","Run the tool.","Copy the HEX codes it returns."],
 tips:["Crop to the area you care about first so background colours do not dominate."],
 traps:["Colours are sampled, so a tiny accent colour may not appear.","Photo compression can shift exact brand colours slightly."],
 cheat:[{t:"HEX colour format",c:["Form","Example"],r:[["6 digits","#0f766e"],["3 digits","#0fe"],["8 digits with alpha","#0f766e80"]]}],
 faq:[["Where do I convert the HEX values?","Use the Colour Converter for RGB, HSL, CMYK and OKLCH."]],
 related:["color-full","color-picker","color-ops","colorblind-sim"]
};

TOOL_DOCS["ocr"]={
 lead:"Recognise text in a photo, scan or PDF using Tesseract.js in your browser. English language data downloads once from a CDN, after which recognition runs on your device.",
 steps:["Choose an image or a PDF (the first 5 pages are read).","Run the tool and wait for the English language data on first use.","Copy the recognised text."],
 tips:["Use a straight, well-lit, high-contrast image for the best accuracy."],
 traps:["It needs a network connection the first time to fetch language data.","Handwriting and poor scans give weak results, and the tool says so.","Only English is described, and PDFs are limited to the first 5 pages."],
 cheat:[{t:"Improving OCR results",c:["Problem","Fix"],r:[["Skewed page","Rotate it upright first"],["Low resolution","Use a sharper photo or scan around 300 DPI"],["Shadows","Photograph under even light"],["Coloured background","Convert to greyscale"]]}],
 faq:[["Does it make a searchable PDF?","Use OCR to Searchable PDF for that."]],
 related:["ocr-search-pdf","image-grayscale","image-rotate","ai-chatpdf"]
};

TOOL_DOCS["video-frame"]={
 lead:"Grab a single frame of a video as a JPG at a chosen second, locally, for thumbnails and evidence stills. It does frame capture only, not re-encoding.",
 steps:["Choose a video file.","Set Second to capture (default 1, decimals such as 0.5 allowed).","Run the tool and download the JPG."],
 tips:["For many frames at once use Video Thumbnails Grid."],
 traps:["The video must be in a format your browser can play.","The result is a JPG, so there is no transparency and some compression."],
 cheat:[{t:"Time to frame number",c:["Frame rate","Frame at 1.0 s"],r:[["24 fps","frame 24"],["30 fps","frame 30"],["60 fps","frame 60"]]}],
 faq:[["Is the video uploaded?","No. The description states the frame is grabbed without uploading the video."]],
 related:["video-thumbs","video-studio","video-metadata","video-trim"]
};

TOOL_DOCS["image-cropsquare"]={
 lead:"Centre-crop an image to a square for avatars, product thumbnails and social profile pictures.",
 steps:["Choose or drop an image.","Run the tool.","Download the square crop."],
 tips:["Check that the subject is near the centre, since the crop takes the middle."],
 traps:["The crop is always centred, so you cannot shift the area. Use Image Cropper for custom regions.","The longer side is cut off and that content is lost."],
 cheat:[{t:"Common square sizes",c:["Use","Pixels"],r:[["Instagram post","1080x1080"],["Profile picture","400x400"],["Favicon source","512x512"]]}],
 faq:[["Can I choose the crop position?","Not here. Image Cropper lets you set ratio and region."]],
 related:["img-crop","img-circle","image-resize","favicon-set"]
};

TOOL_DOCS["image-invert"]={
 lead:"Invert every colour in an image to make a negative, check dark-screenshot appearance or preview prints.",
 steps:["Choose or drop an image.","Run the tool.","Download the inverted image."],
 tips:["Inverting twice returns the original colours, apart from re-compression loss."],
 traps:["Inverting a photo does not give a good dark mode for a screenshot, since images and shadows flip too."],
 cheat:[{t:"How inversion works",c:["Original","Inverted"],r:[["White #ffffff","Black #000000"],["Red #ff0000","Cyan #00ffff"],["Mid grey #808080","#7f7f7f"]]}],
 faq:[["Is the file uploaded?","No, the work happens in the browser."]],
 related:["image-grayscale","img-effects","color-ops"]
};

TOOL_DOCS["srt-cps"]={
 lead:"Check an SRT file for the three things that decide caption readability: characters per second, line length and cue duration.",
 steps:["Paste your SRT text.","Press Run.","Review the cues flagged with problems and edit the subtitles."],
 tips:["Split long cues or extend their timing to bring the reading speed down."],
 traps:["The checker flags cues over about 20 characters per second, lines over about 42 characters and cues under about 0.8 seconds. Your platform may use different limits.","Input without cue timing lines with --> is rejected."],
 cheat:[{t:"Thresholds used by this tool",c:["Check","Limit"],r:[["Characters per second","20"],["Characters per line","42"],["Minimum cue duration","0.8 s"]]}],
 faq:[["How is CPS calculated?","Characters of cue text divided by the cue duration in seconds."]],
 related:["srt-shift","srt-vtt","srt-generator"]
};

TOOL_DOCS["grid-gen"]={
 lead:"Generate CSS Grid code: a fixed-column layout, a responsive auto-fit variant that needs no media queries, and a stack rule for small screens.",
 steps:["Set Columns (1 to 12), Gap in px and the Responsive min item width.","Press Run.","Copy the fixed grid, the auto-fit grid or both."],
 tips:["Prefer the auto-fit version for card lists. Items wrap by themselves."],
 traps:["Columns are capped at 12 and the minimum item width at 120 to 600 px by the form.","The fixed grid only stacks on small screens if you keep the included media query."],
 cheat:[{t:"Grid values",c:["Value","Meaning"],r:[["repeat(3, 1fr)","Three equal columns"],["repeat(auto-fit, minmax(260px, 1fr))","As many 260px+ columns as fit"],["gap: 16px","Space between rows and columns"],["grid-column: span 2","Item covers two columns"]]}],
 faq:[["auto-fit or auto-fill?","auto-fit collapses empty tracks so items stretch. auto-fill keeps the empty tracks."]],
 related:["css-bg-gen","css-border-gen","viewport-units","radius-gen"]
};

/* ---------- AI Tools (models download once, inference runs on device) ---------- */
TOOL_DOCS["ai-sentiment"]={
 lead:"Classify text as positive or negative with a confidence score. The DistilBERT SST-2 model (67 MB) downloads once from a CDN, then runs on your device, so your text is never uploaded.",
 steps:["Paste the text (the first 3000 characters are used).","Press Run. The first run downloads the model, so allow time and a connection.","Read the label and the percentage breakdown."],
 tips:["Run reviews or feedback one at a time, or a paragraph at a time, for a clearer signal."],
 traps:["It gives only positive or negative, with no neutral class.","English only. Sarcasm, negation and mixed opinions can fool it.","Long text is truncated, so only the start is judged."],
 cheat:[{t:"Model facts",c:["Item","Value"],r:[["Model","DistilBERT fine-tuned on SST-2"],["Download","about 67 MB, first use only"],["Licence","Apache-2.0"],["Output","POSITIVE or NEGATIVE plus confidence"]]}],
 faq:[["Does it need the internet?","Only for the first model download. After that the analysis runs locally."],["Is a high confidence always right?","No. Confidence reflects the model's certainty, not truth."]],
 related:["ai-zeroshot","ai-summarize","ai-ner","ai-semantic"]
};

TOOL_DOCS["ai-semantic"]={
 lead:"Rank lines of text by meaning rather than shared words. Line 1 is your query and every other line is a candidate, scored with a MiniLM embedding model that runs on your device.",
 steps:["Put your query on line 1.","Put each candidate passage on its own line below (at least 2).","Press Run. The 23 MB model downloads on first use.","Read the ranked list, best match first."],
 tips:["Keep each candidate to one sentence or short passage for the cleanest ranking."],
 traps:["Input is cut to a limited length per line, so very long passages are only partly read.","It ranks, it does not answer. Use Ask a Document for a direct answer."],
 cheat:[{t:"Input layout",c:["Line","Role"],r:[["1","Query"],["2 and onward","Candidates to rank"]]}],
 faq:[["Why does a paraphrase rank high?","The model compares meaning vectors, so wording does not have to match."]],
 related:["ai-qa","ai-zeroshot","ai-summarize","token-counter"]
};

TOOL_DOCS["ai-ner"]={
 lead:"Find people, organisations, places and miscellaneous entities in text and get a redacted copy. A 108 MB BERT-base-NER model downloads once and then runs on your device.",
 steps:["Paste your text (the first 2500 characters are used).","Press Run and wait for the model on first use.","Review the entities found and copy the redacted version."],
 tips:["Treat the output as a first pass and read the redacted text before sharing."],
 traps:["The model misses entities and mislabels some. It is not a guarantee of full redaction.","It does not detect structured identifiers such as phone numbers or account numbers.","Only the first 2500 characters are processed."],
 cheat:[{t:"Entity types in BERT-base-NER",c:["Tag","Meaning"],r:[["PER","Person"],["ORG","Organisation"],["LOC","Location"],["MISC","Other named entity"]]}],
 faq:[["Is my text uploaded?","No. Only the model file is downloaded."]],
 related:["ai-qa","ai-zeroshot","ai-sentiment","image-redaction-studio"]
};

TOOL_DOCS["ai-qa"]={
 lead:"Paste a document, ask a question and get an answer copied word for word from the text. A 66 MB DistilBERT-SQuAD model downloads once and runs on your device.",
 steps:["Paste the document (at least a paragraph, 6000 characters are read).","Type your question in Your question.","Press Run and wait for the model on first use.","Read the extracted answer."],
 tips:["Ask specific factual questions such as a date, amount or name."],
 traps:["The answer is only a span from your text. It cannot summarise or combine facts.","If the answer is not in the text, it may still return a wrong span.","Text beyond the first 6000 characters is ignored."],
 cheat:[{t:"Good and weak questions",c:["Works well","Works poorly"],r:[["What was the fixed pay?","Summarise the document"],["Who signed it?","Why did this happen?"],["When does it start?","Compare section 2 and 3"]]}],
 faq:[["How do I use it with a PDF?","Extract the PDF text first, then paste it here. For generative answers try Chat with PDF."]],
 related:["ai-chatpdf","ai-semantic","ai-summarize","ai-ner"]
};

TOOL_DOCS["ai-detect"]={
 lead:"Detect and box everyday objects in an image such as people, cars, animals and furniture. The roughly 10 MB YOLOS-tiny model downloads once and runs on your device.",
 steps:["Choose an image.","Run the tool and wait for the model on first use.","Review the boxes and labels drawn on the picture."],
 tips:["Use clear, well-lit photos where objects are not tiny."],
 traps:["It is a small model with a fixed set of common classes, so unusual objects are missed.","Small or partly hidden objects are often not detected."],
 cheat:[{t:"Model facts",c:["Item","Value"],r:[["Model","YOLOS-tiny, quantised"],["Download","about 10 MB, first use only"],["Licence","Apache-2.0"],["Runtime","ONNX Runtime Web"]]}],
 faq:[["Is the image uploaded?","No. The description states it is never uploaded."]],
 related:["ai-faceblur","ai-clip","ai-caption","ai-personseg"]
};

TOOL_DOCS["ai-faceblur"]={
 lead:"Find faces in a photo and pixel-blur each one. The 1.3 MB UltraFace model downloads once, and detection and blurring run on your device.",
 steps:["Choose a photo.","Run the tool and wait for the model on first use.","Check that every face is covered, then download the result."],
 tips:["Zoom in on the output to confirm side-on or small faces were caught."],
 traps:["Detection can miss faces that are tiny, turned away or partly hidden, so never assume full coverage.","Blurring only affects faces. Name badges, screens and plates stay visible."],
 cheat:[{t:"Other ways to hide details",c:["Need","Tool"],r:[["Cover any area by hand","Image Redaction Studio"],["Censor a whole image","Pixelate / Censor Image"],["Remove location data","Remove Image Metadata"]]}],
 faq:[["Is it reversible?","No. Keep the original if you may need it, and share only the blurred copy."]],
 related:["image-redaction-studio","image-pixelate","img-stripmeta","ai-detect"]
};

TOOL_DOCS["ai-bgremove"]={
 lead:"Cut the subject out of a photo and download a transparent PNG. The 4.6 MB U2-Netp model downloads once and runs on your device.",
 steps:["Choose a photo.","Run the tool and wait for the model on first use.","Preview the cut-out and download the PNG."],
 tips:["Photos with a clear subject and a contrasting background cut out best."],
 traps:["Fine detail such as hair and glass can be rough.","The output is PNG, so files can be large."],
 cheat:[{t:"Choose the right tool",c:["Situation","Tool"],r:[["Complex photo","AI Background Removal"],["Flat single-colour background","Background Remover (Colour Key)"],["Person, keep sharp, blur behind","AI Person Segmentation"]]}],
 faq:[["Is the photo uploaded?","No. Only the model file is downloaded."]],
 related:["img-bgremove","ai-personseg","image-convert","img-circle"]
};

TOOL_DOCS["ai-personseg"]={
 lead:"Detect the person in a photo and blur the background, replace it with a colour or cut the person out as a transparent PNG. A large 176 MB model downloads once and runs on your device.",
 steps:["Choose a photo.","Pick the Effect: Blur background, Replace background with a colour, or Cut out person.","For the colour effect set the Background colour.","Run, wait for the model on first use, and download the result."],
 tips:["Expect a long first download, so use a good connection and keep the tab open."],
 traps:["The model is 176 MB, which is large for mobile data.","Edges around hair and loose clothing can look rough.","It targets people, not other subjects."],
 cheat:[{t:"Effects",c:["Effect","Result"],r:[["Blur background","Portrait mode look"],["Replace with a colour","Solid colour behind the person"],["Cut out person","Transparent PNG"]]}],
 faq:[["Which tool for products or objects?","Use AI Background Removal, which is not limited to people."]],
 related:["ai-bgremove","ai-faceblur","img-bgremove","image-blur"]
};

TOOL_DOCS["ai-upscale"]={
 lead:"Enlarge an image 4 times with Real-ESRGAN, processed tile by tile on your device. The 4.6 MB model downloads once.",
 steps:["Choose an image.","Run the tool and wait for the model on first use.","Download the upscaled result."],
 tips:["Start with a sharp small image such as a logo or low-resolution photo."],
 traps:["Images larger than 768 px on the longest side are shrunk first, then upscaled 4 times, so large images may not gain resolution.","Upscaling adds plausible detail, it does not recover real detail."],
 cheat:[{t:"Output sizes",c:["Input longest side","Result longest side"],r:[["200 px","800 px"],["512 px","2048 px"],["768 px","3072 px"],["Over 768 px","3072 px (resized down first)"]]}],
 faq:[["Why is the result slow?","It runs a neural network in your browser tile by tile, so large inputs take longer."]],
 related:["image-resize","image-compress","image-convert","ai-colorize"]
};

TOOL_DOCS["ai-caption"]={
 lead:"Generate a one-sentence plain-English description of a photo, useful as a first draft of alt text. About 235 MB of ViT and GPT-2 models download once and run on your device.",
 steps:["Choose an image.","Run the tool and wait for the large model download on first use.","Review the caption and edit it before use."],
 tips:["Add context the model cannot know, such as names and purpose, when writing final alt text."],
 traps:["Captions can be wrong on details, counts and text in the image.","The first download is roughly 235 MB."],
 cheat:[{t:"Alt text habits",c:["Do","Avoid"],r:[["Describe purpose and content","Starting with image of"],["Keep it short","Repeating nearby text"],["Use empty alt for decoration","Keyword stuffing"]]}],
 faq:[["Is the photo uploaded?","No, only the models are downloaded."]],
 related:["ai-clip","ai-detect","image-palette","img-dimensions"]
};

TOOL_DOCS["ai-clip"]={
 lead:"Classify an image against labels you write yourself. CLIP ranks how well each label matches, with no training and no fixed category list. About 147 MB of models download once.",
 steps:["Choose an image.","Edit Labels, one per line.","Run the tool and wait for the model on first use.","Read the ranked scores."],
 tips:["Phrase labels like captions, for example a photo of a dog, as the defaults do."],
 traps:["Scores compare your labels with each other, so a missing true label still produces a winner.","Vague or overlapping labels give flat scores."],
 cheat:[{t:"Label examples",c:["Weak","Better"],r:[["dog","a photo of a dog"],["chart","a screenshot of a dashboard"],["food","a close-up of food"]]}],
 faq:[["Is it limited to a preset list?","No. You supply the labels each time."]],
 related:["ai-zeroshot","ai-caption","ai-detect","ai-semantic"]
};

TOOL_DOCS["ai-zeroshot"]={
 lead:"Score how well each of your own labels fits a piece of text, with no training. A 27 MB MobileBERT MNLI model downloads once and runs on your device.",
 steps:["Paste the text (the first 1500 characters are used).","Edit Labels as a comma-separated list, at least 2.","Press Run and wait for the model on first use.","Read the label scores."],
 tips:["Make labels specific and distinct, such as incident report and feature request."],
 traps:["At least 2 labels are required.","Results are relative to your label set, so a poor label list gives poor answers."],
 cheat:[{t:"Example label sets",c:["Use case","Labels"],r:[["Support tickets","incident report, feature request, billing question, praise"],["Leads","hot lead, cold lead, not relevant"]]}],
 faq:[["Is my text uploaded?","No. Only the model file is downloaded."]],
 related:["ai-sentiment","ai-clip","ai-semantic","ai-ner"]
};

TOOL_DOCS["ai-translate"]={
 lead:"Translate text offline with OPUS-MT models. Choose a language pair, and about 100 MB for that pair downloads once. After that it runs on your device without an API key.",
 steps:["Paste the text (up to 4000 characters are used).","Choose a Language pair.","Press Run and wait for the download on first use.","Copy the translation."],
 tips:["Translate paragraph by paragraph for steadier output."],
 traps:["Only the listed pairs exist, and each pair downloads separately.","Machine translation can make mistakes on names, idioms and technical terms."],
 cheat:[{t:"Available pairs",c:["Pair","Approx download"],r:[["English to Spanish","107 MB"],["Spanish to English","108 MB"],["English to German","101 MB"],["English to French","102 MB"]]}],
 faq:[["Does it work offline?","After the first download of a pair, yes, as the description states."]],
 related:["ai-summarize","ai-chat","ai-zeroshot"]
};

TOOL_DOCS["ai-summarize"]={
 lead:"Write a short abstractive summary in new words with DistilBART. About 271 MB of models download once, then it runs on your device.",
 steps:["Paste an article or report of a few paragraphs.","Press Run and wait for the model on first use.","Read and edit the summary."],
 tips:["It works best on news-style articles and reports."],
 traps:["Abstractive summaries can state things the source did not say, so check them against the text.","Very long input is truncated by the model's limit.","The first download is large."],
 cheat:[{t:"Summary approaches",c:["Type","Behaviour"],r:[["Abstractive (this tool)","Rewrites in its own words"],["Extractive","Lifts existing sentences"]]}],
 faq:[["Is the text uploaded?","No. Only models are downloaded."]],
 related:["ai-qa","ai-chat","ai-translate","token-counter"]
};

TOOL_DOCS["ai-whisper"]={
 lead:"Transcribe English speech to text with Whisper-tiny. About 39 MB of models download once and the audio is never uploaded. Only the first 30-second window is transcribed.",
 steps:["Choose an audio file.","Run the tool and wait for the model on first use.","Copy the transcript."],
 tips:["Trim your clip to the part you need first, since only 30 seconds are read."],
 traps:["Only the first 30 seconds are transcribed.","English only in this build.","Tiny models make more mistakes on accents, noise and jargon."],
 cheat:[{t:"Limits",c:["Item","Value"],r:[["Model","Whisper-tiny.en"],["Language","English only"],["Window","First 30 seconds"],["Download","about 39 MB"]]}],
 faq:[["Why not the browser speech API?","It streams audio to a server. This tool deliberately avoids it."]],
 related:["audio-trim","audio-studio","ai-audioclass","ai-summarize"]
};

TOOL_DOCS["ai-audioclass"]={
 lead:"Name the sounds in an audio clip, such as speech, music, dog barking, sirens or typing, from 527 AudioSet classes. The roughly 87 MB AST model downloads once.",
 steps:["Choose an audio file.","Run the tool and wait for the model on first use.","Read the ranked sound classes."],
 tips:["Use a short clip that holds the sound you care about."],
 traps:["Only about the first 10 seconds are analysed.","Mixed sounds produce several partial matches."],
 cheat:[{t:"Model facts",c:["Item","Value"],r:[["Model","Audio Spectrogram Transformer"],["Classes","527 (AudioSet)"],["Analysed","First ~10 seconds"],["Download","about 87 MB"]]}],
 faq:[["Is the audio uploaded?","No. Only the model file is downloaded."]],
 related:["ai-whisper","audio-inspect","spectrogram","audio-trim"]
};

TOOL_DOCS["ai-chatpdf"]={
 lead:"Ask a question about a PDF. The text is extracted locally with PDF.js and a Qwen2.5-0.5B model answers on your device. The model is about 488 MB and the PDF is never uploaded.",
 steps:["Choose a PDF.","Type Your question about this PDF.","Run and wait for the large model download on first use.","Read the answer and verify it against the document."],
 tips:["Ask narrow questions. For verbatim answers use Ask a Document instead."],
 traps:["Generative answers can be wrong.","A 0.5B model is small and is slow on weak hardware; it is desktop-first.","Scanned PDFs have no text layer, so OCR them first."],
 cheat:[{t:"Choose by need",c:["Need","Tool"],r:[["Exact quote from text","Ask a Document (extractive)"],["Free-form answer","Chat with PDF (this tool)"],["Scanned PDF","OCR to Searchable PDF first"]]}],
 faq:[["Does it need the internet?","Only to download the model once."]],
 related:["ai-qa","ocr-search-pdf","ai-chat","ai-summarize"]
};

TOOL_DOCS["ai-chat"]={
 lead:"Chat with a small language model, Qwen2.5-0.5B-Instruct, running in your tab. First use downloads about 488 MB, then it works offline and nothing is uploaded.",
 steps:["Type a message.","Pick a Style: Balanced, Precise or Creative.","Press Run and wait for the model on first use.","Type /reset to clear the conversation."],
 tips:["Use it for drafts, rewrites and quick questions."],
 traps:["Desktop-first. On phones the tool declines to load.","A 0.5B model is weak at hard reasoning and can state wrong facts.","History is kept only in the tab's memory and the last few turns."],
 cheat:[{t:"Style options",c:["Style","Temperature"],r:[["Balanced","0.7"],["Precise","0.3"],["Creative","1.0"]]}],
 faq:[["Is there an API key?","No. The description says there is no server and no key."]],
 related:["ai-code","ai-chatpdf","ai-summarize","ai-translate"]
};

TOOL_DOCS["ai-code"]={
 lead:"A small code model, Qwen2.5-Coder-0.5B-Instruct, answers coding questions and drafts functions in your tab. It downloads about 610 MB once and nothing is uploaded.",
 steps:["Describe the task or paste code with your question.","Choose a Style: Precise or Balanced.","Press Run and wait for the large download on first use.","Review the answer and test it before use."],
 tips:["State the language and give a small example input and output."],
 traps:["Desktop-first. Phones are declined.","Generated code can be wrong or insecure, so read and test it.","With no language given it prefers Python and SQL."],
 cheat:[{t:"Prompt pattern",c:["Part","Example"],r:[["Task","Write a function that"],["Language","in Python"],["Input and output","reads a CSV, returns a list of dicts"]]}],
 faq:[["Is my code uploaded?","No. Inference runs on your device."]],
 related:["ai-chat","ai-summarize","token-counter"]
};

TOOL_DOCS["ai-settings"]={
 lead:"Bring your own API key for cloud AI tools. Keys stay only on this device, session only by default, and content goes from your browser directly to the provider you choose.",
 steps:["Pick a default provider and model at the top.","On a provider card, paste your key and press Save key. Tick Remember on this device only if you want it kept in this browser.","Press Test key to check the key and load the provider model list.","Choose a model from the picker, or type a custom model ID.","Use Remove key, or Remove all keys, to delete saved keys from this browser."],
 tips:["Several providers have a free tier, and Ollama runs locally with no key at all.","The on-device AI tools need no key, so try those first if you do not want a cloud account."],
 traps:["Remember stores the key in this browser on this device. Never tick it on a shared device.","Testing a key does not save it. Press Save key to keep a key you typed.","Cloud tools send your content to the chosen provider, whose terms and data handling apply. Check the note on each provider card."],
 cheat:[{t:"Where things go",c:["Item","Where it lives"],r:[["API key, default","This browser session only"],["API key, Remember ticked","This browser on this device (localStorage)"],["Your content in a cloud tool","Directly from your browser to the chosen provider"],["Your key or content at Stackpile","Never sent there"]]}],
 faq:[["Does Stackpile see my key?","No. The browser calls the provider directly with your key, and the key is stored only in this browser."],["What if I do not want an API key?","Use the on-device AI tools, which download a model once and run locally with no key."]],
 related:["ai-summarize","ai-chat","token-counter"]
};

/* ---------- CSS generators and colour ---------- */
TOOL_DOCS["random-color"]={
 lead:"Generate random colours and see each as HEX, RGB and HSL, handy as palette starting points. It draws from the browser's secure random source.",
 steps:["Set How many (1 to 50, default 5).","Press Run.","Copy the HEX or HSL values you like."],
 tips:["Pick one colour you like, then build tints and shades with the Colour Tints tool."],
 traps:["Colours are fully random, so there is no guarantee of contrast or harmony. Check text contrast before using them.","Results change on every run, so copy the ones you want."],
 cheat:[{t:"Colour formats",c:["Format","Example"],r:[["HEX","#F2517C"],["RGB","rgb(242, 81, 124)"],["HSL","hsl(345, 87%, 62%)"]]}],
 faq:[["Can I get more than 50?","No, the count is capped at 50 per run."]],
 related:["color-picker","color-full","color-ops","colorblind-sim"]
};

TOOL_DOCS["glass-css"]={
 lead:"Generate frosted-glass (glassmorphism) CSS from a tint colour, tint opacity and blur, as a ready .glass block with backdrop-filter, border and shadow.",
 steps:["Enter a 6-digit HEX Tint colour.","Set Tint opacity (%) and Blur (px).","Press Run and copy the .glass rule."],
 tips:["Place the element over a colourful image or gradient so the blur is visible."],
 traps:["Over a plain white background the glass effect is invisible.","The colour must be 6 digits like #ffffff, not a 3-digit shorthand.","backdrop-filter needs browser support. The output includes the -webkit- prefix."],
 cheat:[{t:"Properties used",c:["Property","Role"],r:[["background: rgba()","Translucent tint"],["backdrop-filter: blur()","Blurs what is behind"],["border: 1px solid rgba()","Light edge"],["box-shadow","Lifts the panel"]]}],
 faq:[["Why do I see no blur?","backdrop-filter only blurs content behind the element. Put something behind it."]],
 related:["neumorphism","neobrutalism","css-bg-gen","gradient"]
};

TOOL_DOCS["button-css"]={
 lead:"Produce a complete button style as copy-paste CSS: colours, radius, padding, plus hover, active and focus states.",
 steps:["Set Background and Text colour.","Set the Corner radius in px and choose Small, Medium or Large.","Press Run and copy the .btn rules."],
 tips:["Keep the focus-visible rule. It helps keyboard users."],
 traps:["Pick text and background colours with enough contrast. The tool does not check this.","Class name .btn may clash with a framework such as Bootstrap, so rename it if needed."],
 cheat:[{t:"Size options",c:["Size","Padding"],r:[["Small","8px 16px"],["Medium","11px 22px"],["Large","14px 30px"]]},{t:"States generated",c:["State","Effect"],r:[[":hover","Slightly brighter"],[":active","Moves down 1px"],[":focus-visible","Outline ring"]]}],
 faq:[["Does it include a disabled style?","The generated block includes disabled handling along with the other states."]],
 related:["radius-gen","glass-css","neobrutalism","color-full"]
};

TOOL_DOCS["blob-css"]={
 lead:"Create organic blob shapes. Four percentages become the eight-value border-radius syntax, computed for you.",
 steps:["Enter Top, Right, Bottom and Left percentages (defaults 38, 62, 55, 45).","Press Run.","Copy the CSS and apply it to a square or rectangular element."],
 tips:["Apply it to an element with equal width and height for the roundest blobs."],
 traps:["It only changes border-radius, so the shape is a rounded box, not an arbitrary outline.","Values far from 50 give sharper shapes."],
 cheat:[{t:"Eight-value border-radius",c:["Part","Meaning"],r:[["Before the slash","Horizontal radii: TL TR BR BL"],["After the slash","Vertical radii: TL TR BR BL"],["50% 50% 50% 50% / 50% 50% 50% 50%","Ellipse or circle"]]}],
 faq:[["Can I animate it?","Yes, transition or animate border-radius between two sets of values."]],
 related:["radius-gen","clip-path-gen","gradient","css-border-gen"]
};

TOOL_DOCS["text-shadow-gen"]={
 lead:"Build a text-shadow from X offset, Y offset, blur and colour, and get layered presets such as retro, neon and long shadow computed from one colour.",
 steps:["Set X offset, Y offset, Blur and Colour.","Press Run.","Copy the single shadow or one of the layered presets."],
 tips:["Soft shadows use a larger blur and low opacity. Hard retro shadows use blur 0."],
 traps:["Low-contrast shadows reduce legibility instead of helping it.","Many stacked shadows can slow rendering on large text."],
 cheat:[{t:"text-shadow syntax",c:["Part","Example"],r:[["Offset and blur","2px 3px 4px"],["With colour","2px 3px 4px rgba(0,0,0,.4)"],["Multiple layers","0 0 4px #fff, 0 0 12px #0ff"],["No blur","3px 3px 0 #000"]]}],
 faq:[["Does it affect box shapes?","No. Use box-shadow for elements."]],
 related:["neobrutalism","neumorphism","glass-css","font-preview"]
};

TOOL_DOCS["viewport-units"]={
 lead:"Convert a pixel size to vw, vh, vmin and vmax for a given viewport, and see what 1vw and 1vh equal in pixels.",
 steps:["Enter Viewport width and height in px (default 1440 by 900).","Enter the Size to convert in px.","Press Run to read all four units."],
 tips:["Use vmin for elements that should scale with the shorter side on both orientations."],
 traps:["Mobile browsers change the visible height as the address bar moves, so vh can differ from what you see.","Both viewport values must be positive."],
 cheat:[{t:"Viewport units",c:["Unit","Equals"],r:[["1vw","1% of viewport width"],["1vh","1% of viewport height"],["1vmin","1% of the shorter side"],["1vmax","1% of the longer side"],["dvh","Dynamic viewport height on mobile"]]}],
 faq:[["Why does my result differ on a phone?","Browser toolbars change the viewport height. Consider dvh or svh units."]],
 related:["ppi-calc","aspect","grid-gen","golden-ratio"]
};

TOOL_DOCS["golden-ratio"]={
 lead:"Split a length by the golden ratio (1.618) to get proportional layout widths, image crops and type sizes.",
 steps:["Enter a positive number such as a width in px.","Press Run.","Read the larger and smaller parts and the type scale sequence."],
 tips:["Use it as a starting guide for proportions, then adjust by eye."],
 traps:["It needs a positive number. Zero or text is rejected.","Results are rounded to one decimal place."],
 cheat:[{t:"Golden ratio values",c:["Item","Value"],r:[["phi","1.6180339887"],["1 / phi","0.618"],["Larger part of 1000","618.0"],["Smaller part of 1000","382.0"]]}],
 faq:[["What is the type pairing line?","It repeats division by phi to give a descending size sequence from your number."]],
 related:["aspect","viewport-units","font-pairing","print-size"]
};

TOOL_DOCS["kokoro-tts"]={
 lead:"Neural text to speech that runs in your browser with the Kokoro-82M model. About 117 MB of models download once and are cached. Text is not uploaded.",
 steps:["Type or paste text.","Choose a Voice.","Press Run and wait for the model download on first use.","Play or download the generated audio."],
 tips:["Use this for natural narration and the plain browser voice tool as a zero-download fallback."],
 traps:["The first run downloads about 117 MB, so use a good connection.","Languages are English, French, Spanish and Japanese.","Generation on a slow device can take a while for long text."],
 cheat:[{t:"Model facts",c:["Item","Value"],r:[["Model","Kokoro-82M, Apache-2.0"],["Download","about 117 MB, cached"],["Languages","English, French, Spanish, Japanese"],["Server or API key","None"]]}],
 faq:[["How does it differ from Text to Speech (Browser Voice)?","The browser voice is your operating system's voice with no download. Kokoro is a neural model with higher quality."]],
 related:["tts","ai-whisper","audio-studio","voice-recorder"]
};

/* ---------- Audio quick tools ---------- */
TOOL_DOCS["audio-trim"]={
 lead:"Cut a section out of an audio file by start and end seconds and get that slice back as a WAV. Decoding and cutting happen locally with WebAudio.",
 steps:["Choose an audio file.","Set Start (seconds) and End (seconds, blank means to the end).","Run the tool and download the WAV."],
 tips:["Use Audio Studio if you want to see the waveform and drag handles."],
 traps:["Output is WAV, which is much larger than MP3.","Only files your browser can decode will load."],
 cheat:[{t:"Time conversion",c:["Time","Seconds"],r:[["0:30","30"],["1:00","60"],["2:30","150"],["1:00:00","3600"]]}],
 faq:[["Is the file uploaded?","No. The description says nothing is uploaded."]],
 related:["audio-studio","audio-silence","audio-merge","video-trim"]
};

TOOL_DOCS["audio-reverse"]={
 lead:"Play an audio file backwards by flipping every sample, then export it as WAV, all on your device.",
 steps:["Choose an audio file.","Run the tool.","Download the reversed WAV."],
 tips:["Trim to the part you want first, to keep the file small."],
 traps:["Output is an uncompressed WAV, so long files are large.","Reversed speech will not reveal anything reliably, it is mainly for effects."],
 cheat:[{t:"Common uses",c:["Use","Why"],r:[["Reverse cymbal","Build-up effect"],["Backwards vocal","Creative effect"],["Test reversed audio","Checking for hidden sounds"]]}],
 faq:[["Can I undo it?","Run the tool on the result to flip it back."]],
 related:["audio-studio","audio-speed","audio-trim","audio-volume"]
};

TOOL_DOCS["audio-speed"]={
 lead:"Speed up or slow down an audio file by resampling. Pitch changes with speed, like tape. Output is a WAV processed locally.",
 steps:["Choose an audio file.","Pick a Speed from 0.5x to 2x.","Run the tool and download the WAV."],
 tips:["Use Change Tempo (Keep Pitch) if you do not want the pitch to move."],
 traps:["Faster speeds raise pitch and slower speeds lower it.","Output is WAV, so size grows with length."],
 cheat:[{t:"Speed options",c:["Speed","Effect"],r:[["0.5x","Half speed, one octave lower"],["0.75x","Slower"],["1.25x","Slightly faster"],["1.5x","Fast"],["2x","Double speed, one octave higher"]]}],
 faq:[["Why does it sound like a chipmunk at 2x?","Resampling raises the pitch along with the speed."]],
 related:["audio-tempo-change","audio-pitch","audio-tempo","audio-studio"]
};

TOOL_DOCS["audio-volume"]={
 lead:"Change an audio file's volume (above 100 percent boosts and can clip) and add a fade in and fade out. Exported as WAV, all local.",
 steps:["Choose an audio file.","Set Volume (%), Fade in and Fade out in seconds.","Run the tool and download the WAV."],
 tips:["Use Audio Normaliser if you want a target loudness rather than a manual gain."],
 traps:["Boosting past the peak causes clipping and distortion.","The volume field accepts 1 to 400 percent."],
 cheat:[{t:"Gain and decibels",c:["Volume","Change in dB"],r:[["50%","about -6 dB"],["100%","0 dB"],["150%","about +3.5 dB"],["200%","about +6 dB"]]}],
 faq:[["Why does it sound distorted at 300%?","Samples that exceed full scale are clipped."]],
 related:["audio-normalize","audio-studio","audio-trim","audio-merge"]
};

TOOL_DOCS["audio-merge"]={
 lead:"Join two or more audio files end to end into one WAV, for example an intro onto an episode. Files are decoded and joined locally.",
 steps:["Choose two or more audio files in play order.","Run the tool.","Download the merged WAV."],
 tips:["Pick the files in the order you want them to play."],
 traps:["Files with different sample rates or channels are decoded to the browser's format, so check the join.","Output is WAV, so the merged file can be large."],
 cheat:[{t:"Joining checklist",c:["Check","Why"],r:[["Order","Selection order is play order"],["Loudness","Normalise clips before joining"],["Silence","Trim gaps at the ends"]]}],
 faq:[["Is audio uploaded?","No. Files are decoded and concatenated locally."]],
 related:["audio-trim","audio-normalize","audio-studio","audio-channels"]
};

TOOL_DOCS["voice-recorder"]={
 lead:"Record from your microphone in the browser and download the take as a file. The browser recorder runs locally and stops the mic when you finish.",
 steps:["Press Start recording and allow microphone access.","Speak, then press Stop.","Play the take back or download it."],
 tips:["Record a short test and check the level before a long take."],
 traps:["The browser asks for microphone permission and recording cannot start without it.","The saved file format is whatever your browser's recorder produces."],
 cheat:[{t:"Recording habits",c:["Tip","Why"],r:[["Use headphones","Avoids echo and feedback"],["Stay 15 to 20 cm from the mic","Even level"],["Record in a quiet room","Less noise to remove"]]}],
 faq:[["Does the recording leave my device?","No. The description says it never leaves your device."]],
 related:["audio-studio","audio-trim","ai-whisper","webcam-recorder"]
};

TOOL_DOCS["screen-recorder"]={
 lead:"Record your whole screen, one window or one tab and download the capture as a WebM video. You choose what is shared in the browser's own picker.",
 steps:["Press Start screen recording.","Choose a screen, window or tab in the browser picker.","Press Stop when done.","Download the WebM."],
 tips:["Record a single tab or window when you can, so private content stays out of the video."],
 traps:["Desktop Chrome, Edge and Firefox support screen capture. Most phone browsers do not.","Output is WebM, which some editors do not open. Convert it with Video Converter if needed."],
 cheat:[{t:"What to capture",c:["Option","Captures"],r:[["Entire screen","Everything visible, all windows"],["Window","One application window"],["Tab","One browser tab, optionally with its audio"]]}],
 faq:[["Is it uploaded?","No. The file is made locally."]],
 related:["video-convert","video-trim","video-gif","webcam-recorder"]
};

TOOL_DOCS["tone-generator"]={
 lead:"Generate a pure test tone: choose a frequency and wave shape, hear it live, or render a 3-second WAV for speaker tests, tuning and demos.",
 steps:["Move the frequency slider (40 to 4000 Hz).","Choose a Wave shape: sine, square, sawtooth or triangle.","Press Play tone to listen, or Render WAV to get a file."],
 tips:["Keep the volume low when you start."],
 traps:["Square and sawtooth waves sound much louder than sine at the same setting.","The rendered file is a fixed 3 seconds."],
 cheat:[{t:"Reference frequencies",c:["Note","Hz"],r:[["A4 (concert A)","440"],["Middle C (C4)","261.63"],["E4","329.63"],["A3","220"]]},{t:"Wave shapes",c:["Shape","Character"],r:[["Sine","Pure, no harmonics"],["Square","Hollow, odd harmonics"],["Sawtooth","Bright, buzzy"],["Triangle","Soft, between sine and square"]]}],
 faq:[["Can it sweep frequencies?","Use Frequency Sweep Generator for that."]],
 related:["freq-sweep","dtmf-audio","audio-tempo","spectrogram"]
};

TOOL_DOCS["meme-generator"]={
 lead:"Add top and bottom caption text to any image in a bold outlined meme style, drawn locally on a canvas and downloaded as PNG.",
 steps:["Choose or drop an image.","Edit Top text and Bottom text.","Run the tool and download the PNG."],
 tips:["Keep captions short so they fit across the image."],
 traps:["Very long captions may become small or run past the image edge.","Only top and bottom text is offered."],
 cheat:[{t:"Caption tips",c:["Do","Avoid"],r:[["Short setup and punchline","Long sentences"],["High contrast outline","Thin text"],["Use a landscape image","Very narrow crops"]]}],
 faq:[["Is the image uploaded?","No. It is drawn locally."]],
 related:["img-caption","img-border","image-resize","image-compress"]
};

TOOL_DOCS["color-full"]={
 lead:"Convert one HEX colour into RGB, HSL, HSV, CMYK and OKLCH for print, CSS Color 4 and design handoff.",
 steps:["Enter a HEX colour such as #F2517C (3 or 6 digits).","Press Run.","Copy the format you need."],
 tips:["Use OKLCH for perceptually even palettes in modern CSS."],
 traps:["CMYK here is a simple mathematical conversion, not a profile-based match, so printed colour will differ.","Only HEX input is accepted."],
 cheat:[{t:"Colour spaces",c:["Space","Used for"],r:[["RGB","Screens"],["HSL","Intuitive CSS tweaking"],["HSV","Colour pickers"],["CMYK","Print"],["OKLCH","Perceptual CSS Color 4"]]}],
 faq:[["Will printed CMYK match the screen?","Not exactly. Ask your printer for a proof."]],
 related:["color-picker","color-ops","colorblind-sim","random-color","image-palette"]
};

TOOL_DOCS["colorblind-sim"]={
 lead:"Simulate how HEX colours appear with deuteranopia, protanopia and tritanopia. Enter one colour per line and get the simulated HEX values.",
 steps:["Enter one 6-digit HEX colour per line.","Press Run.","Compare the three simulated results."],
 tips:["Check that important pairs such as red and green status colours stay distinguishable."],
 traps:["Lines that are not 6-digit HEX are skipped.","The simulation uses linear approximations. It is useful for spotting clashes, not a medical model."],
 cheat:[{t:"Types simulated",c:["Type","Affects"],r:[["Protanopia","Red perception"],["Deuteranopia","Green perception"],["Tritanopia","Blue and yellow perception"]]}],
 faq:[["Can I test an image?","Use Colour Blindness Simulator (Image)."]],
 related:["img-cbsim","color-full","color-picker","color-ops"]
};

TOOL_DOCS["font-stack"]={
 lead:"Type a style word such as sans, serif, mono, rounded, system or editorial and get a production font-family stack with usage CSS.",
 steps:["Enter one of the style words.","Press Run.","Copy the font-family declaration."],
 tips:["System stacks need no download and do not block rendering."],
 traps:["An unknown word returns the list of supported styles instead of a stack.","Webfont names in the stack only apply if you load or self-host those fonts."],
 cheat:[{t:"Style words",c:["Word","Leads with"],r:[["sans","Inter"],["serif","Georgia"],["mono","IBM Plex Mono"],["rounded","Nunito"],["system","system-ui"],["editorial","Playfair Display"]]}],
 faq:[["Why list fallbacks?","If the first font is missing the browser tries each next name until one is available."]],
 related:["font-pairing","font-preview","text-shadow-gen"]
};

TOOL_DOCS["clip-path-gen"]={
 lead:"Get clip-path CSS for common shapes: circle, ellipse, triangle, diamond, hexagon, pentagon, star and chevron.",
 steps:["Type a shape name such as hexagon.","Press Run.","Copy the clip-path rule onto your element."],
 tips:["Pair a clip-path with a gradient or image background for a shaped hero."],
 traps:["Clipping hides the outside area but the layout box stays rectangular.","Shadows and borders are clipped away too."],
 cheat:[{t:"Shape names",c:["Name","Function"],r:[["circle","circle(50% at 50% 50%)"],["triangle","polygon(50% 0%, 0% 100%, 100% 100%)"],["diamond","polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)"],["ellipse","ellipse(60% 40% at 50% 50%)"]]}],
 faq:[["What if I type an unknown shape?","It lists the available shapes."]],
 related:["blob-css","radius-gen","css-border-gen","gradient"]
};

TOOL_DOCS["srt-generator"]={
 lead:"Turn timed lines into an SRT subtitle file. Write each line as a start time in seconds followed by text, for example 0 Hello. Each caption shows for 3 seconds.",
 steps:["Enter one caption per line as seconds then text.","Press Run.","Copy the SRT into a .srt file."],
 tips:["Space start times at least 3 seconds apart or the captions will overlap."],
 traps:["Each cue is fixed at 3 seconds long.","Lines that do not begin with a number are skipped."],
 cheat:[{t:"Input to output",c:["Input line","SRT timing"],r:[["0 Welcome","00:00:00,000 --> 00:00:03,000"],["4 Next point","00:00:04,000 --> 00:00:07,000"],["65 Later","00:01:05,000 --> 00:01:08,000"]]}],
 faq:[["Can I change the duration?","Not here. Edit the end times afterwards or shift them with the SRT time shifter."]],
 related:["srt-shift","srt-vtt","srt-cps","podcast-chapters"]
};

TOOL_DOCS["audio-tempo"]={
 lead:"Music maths: enter an original BPM and a semitone shift to get the speed ratio, percent change and new BPM when pitch moves with speed.",
 steps:["Enter BPM, semitones separated by a comma, such as 120, 2.","Press Run.","Read the ratio, percent change and new tempo."],
 tips:["Use negative semitones to lower pitch and slow the tempo."],
 traps:["The result assumes pitch and speed change together, like tape. A keep-pitch stretch is different.","Both numbers are required."],
 cheat:[{t:"Semitone ratios",c:["Semitones","Speed ratio"],r:[["+1","1.0595"],["+2","1.1225"],["+7","1.4983"],["+12","2.0"],["-12","0.5"]]}],
 faq:[["What is the formula?","Ratio equals 2 to the power of semitones divided by 12."]],
 related:["audio-pitch","audio-speed","audio-tempo-change","tone-generator"]
};

/* ---------- Studios, video, audio processing, design extras ---------- */
TOOL_DOCS["favicon-svg"]={
 lead:"Generate an SVG favicon from one letter and two colours, with the HTML link tag to use it.",
 steps:["Enter Letter, background colour, foreground colour separated by commas, for example T, #26190E, #FFCF4D.","Press Run.","Save the SVG as favicon.svg and add the link tag to your page head."],
 tips:["SVG favicons scale to every size. Add a 180 by 180 PNG apple-touch-icon for older iOS."],
 traps:["Only the first character is used, and it is upper-cased.","Missing colours fall back to defaults, so write all three values."],
 cheat:[{t:"Favicon link tags",c:["Type","Tag"],r:[["SVG","<link rel=\"icon\" type=\"image/svg+xml\" href=\"favicon.svg\">"],["ICO","<link rel=\"icon\" href=\"/favicon.ico\">"],["Apple touch","<link rel=\"apple-touch-icon\" href=\"/apple-touch-icon.png\">"]]}],
 faq:[["Need a full set of sizes?","Use Favicon Set Generator for ICO, PNG sizes and a manifest from one image."]],
 related:["favicon-set","svg-png","svg-viewer","svg-optimizer"]
};

TOOL_DOCS["dtmf-chart"]={
 lead:"Look up the dual-tone frequency pair for each phone keypad character. Type digits 0 to 9, star, hash and A to D to get the two tones for each.",
 steps:["Type keypad characters such as 1800.","Press Run.","Read the low and high frequency for each character."],
 tips:["Use DTMF Tone Generator (Audio) when you want to hear or save the tones."],
 traps:["Characters outside 0 to 9, *, # and A to D cause an error.","A to D are extended keys that most phones do not have."],
 cheat:[{t:"DTMF frequencies (Hz)",c:["Row","1209","1336","1477","1633"],r:[["697","1","2","3","A"],["770","4","5","6","B"],["852","7","8","9","C"],["941","*","0","#","D"]]}],
 faq:[["Why two tones?","Each key plays one low-group and one high-group sine at the same time, which makes it easy to tell from speech."]],
 related:["dtmf-audio","tone-generator","freq-sweep","spectrogram"]
};

TOOL_DOCS["photo-editor"]={
 lead:"A photo studio in the browser: tone sliders, filters, crop, rotate, straighten and keystone, text and shapes, brush and layers, frames, before and after compare, and full-resolution export.",
 steps:["Choose a photo or press Try a demo photo.","Adjust sliders such as exposure, shadows, vibrance, temperature, sharpness, vignette and grain, or tap a filter.","Crop, rotate, add text, shapes or other layers as needed.","Export as PNG, JPEG, WebP or AVIF."],
 tips:["Use Ctrl+Z and Ctrl+Shift+Z for undo and redo, and the split compare to check the change."],
 traps:["AVIF export depends on browser support.","Very large photos may be slow on weak devices."],
 cheat:[{t:"Shortcuts",c:["Keys","Action"],r:[["Ctrl+Z","Undo"],["Ctrl+Shift+Z","Redo"],["Space","As listed in the editor for pan or compare"]]},{t:"Export formats",c:["Format","Note"],r:[["PNG","Lossless"],["JPEG","Smallest photos"],["WebP","Small, supports transparency"],["AVIF","Very small, newer browsers"]]}],
 faq:[["Is my photo uploaded?","The editor is a client-side tool and works on a local canvas."]],
 related:["img-effects","image-compress","img-crop","screenshot-studio"]
};

TOOL_DOCS["screenshot-studio"]={
 lead:"Frame a screenshot like a product shot: solid, gradient or mesh backdrops, browser, macOS, Windows, phone or laptop frames, 3D tilt, annotations and redaction, then copy or export it.",
 steps:["Choose a screenshot, drop it, paste with Ctrl+V, or try the demo.","Pick a backdrop and a device frame.","Add arrows, text, highlights or blur and pixelate marks.","Use Copy PNG or export at full resolution."],
 tips:["Use Undo mark to remove the last annotation."],
 traps:["Mesh backdrops and large exports can be heavy on small devices.","Blur and pixelate marks are for light redaction. Use the redaction studio for sensitive content."],
 cheat:[{t:"Frame types",c:["Frame","Good for"],r:[["Browser","Web app screens"],["macOS or Windows","Desktop software"],["Phone","Mobile apps"],["Laptop","Dashboards and docs"]]}],
 faq:[["Can I copy straight to the clipboard?","Yes, there is a one-click Copy PNG."]],
 related:["device-mockup-studio","image-redaction-studio","img-winframe","photo-editor"]
};

TOOL_DOCS["device-mockup-studio"]={
 lead:"Place a screenshot in a phone, tablet, laptop or browser frame. The frames are drawn on canvas by the tool, with no stock photos and no upload.",
 steps:["Choose a screenshot.","Pick a Device frame: Phone, Tablet, Laptop or Browser window.","For the browser frame, edit the Browser URL text.","Run and download the mockup."],
 tips:["Use a screenshot with a matching aspect ratio for the chosen device."],
 traps:["A screenshot with the wrong aspect ratio will be fitted or cropped in the frame.","The URL field only applies to the browser frame."],
 cheat:[{t:"Device frames",c:["Frame","Option"],r:[["Phone","phone"],["Tablet","tablet"],["Laptop","laptop"],["Browser window","browser, with custom URL"]]}],
 faq:[["Is there a window-only mockup?","Window Frame Mockup adds macOS or Windows window chrome."]],
 related:["img-winframe","screenshot-studio","img-border","image-resize"]
};

TOOL_DOCS["image-redaction-studio"]={
 lead:"Draw blackout, heavy blur or pixelate boxes directly on a photo or screenshot, with undo, clear and full-resolution PNG export. Underlying pixels are permanently destroyed in the exported file.",
 steps:["Choose, drop or paste an image, or try the demo receipt.","Click and drag to draw boxes over what to hide, choosing blackout, blur or pixelate.","Use Undo box or Clear all as needed.","Export the PNG."],
 tips:["Use blackout for the most sensitive items such as numbers and names."],
 traps:["Check the exported PNG, not the preview, before sharing.","Light blur can sometimes be reversed visually, so use blackout for secrets."],
 cheat:[{t:"Choosing a method",c:["Method","Strength"],r:[["Blackout","Strongest"],["Heavy blur","Strong"],["Pixelate","Good, but use large blocks"]]}],
 faq:[["Are hidden pixels really removed?","The description states underlying pixels are permanently destroyed in the exported file."]],
 related:["image-pixelate","ai-faceblur","img-stripmeta","screenshot-studio"]
};

TOOL_DOCS["batch-image"]={
 lead:"Process many images at once: set a max width, convert the format, recompress, and download everything as one ZIP. Decoding and zipping happen locally.",
 steps:["Choose several images.","Set Max width (blank keeps the original), Convert to, and Quality.","Run the tool.","Download the ZIP."],
 tips:["Quality around 80 gives good size savings for photos."],
 traps:["Converting to JPG removes transparency.","Many large photos use a lot of browser memory, so work in smaller batches."],
 cheat:[{t:"Options",c:["Setting","Choices"],r:[["Convert to","JPG, PNG, WebP or keep format"],["Quality","10 to 100 percent (default 82)"],["Max width","pixels, blank for original"]]}],
 faq:[["Is there a target file size option?","Not here. Use Image Compressor for that."]],
 related:["image-compress","image-resize","batch-transform","contact-sheet"]
};

TOOL_DOCS["video-gif"]={
 lead:"Turn a short clip into an animated GIF, encoded in your browser with a built-in GIF89a encoder and a 256-colour palette. It works best for clips up to about 10 seconds.",
 steps:["Choose a video.","Pick Frames per second (5, 8 or 10), Width (320, 480 or 640) and Max seconds.","Run the tool.","Download the GIF."],
 tips:["Lower fps and width keep the GIF small."],
 traps:["GIF files grow fast with length and size.","The 256-colour palette causes banding on photographic footage.","Max seconds is limited to 1 to 15."],
 cheat:[{t:"Size levers",c:["Setting","Effect on size"],r:[["Lower width","Large saving"],["Lower fps","Saving"],["Shorter duration","Large saving"]]}],
 faq:[["Is the video uploaded?","No. Frames are sampled and encoded locally."]],
 related:["video-studio","gif-editor","gif-maker","video-trim"]
};

TOOL_DOCS["gif-editor"]={
 lead:"Inspect a GIF's frames, resize it, change playback speed or split it into PNG frames. Frame decoding uses the browser's ImageDecoder where available.",
 steps:["Choose a GIF.","Set New width and Speed (0.5x, 1x, 1.5x, 2x).","Choose the Action: re-encode (resize or speed) or split frames.","Run and download the result."],
 tips:["Use Chrome or Edge for full frame decoding."],
 traps:["Where ImageDecoder is missing the tool reports the GIF and extracts only the first frame.","Resizing up does not add detail."],
 cheat:[{t:"Speed options",c:["Speed","Effect"],r:[["0.5x","Slower"],["1x","Unchanged"],["1.5x","Faster"],["2x","Twice as fast"]]}],
 faq:[["Can I make a GIF from images?","Use GIF Maker (Images to GIF)."]],
 related:["gif-maker","video-gif","image-compress","image-splitter"]
};

TOOL_DOCS["video-compress"]={
 lead:"Compress a video by re-encoding it in real time through MediaRecorder at a lower resolution and bitrate. It is a partial solution limited by browser codecs.",
 steps:["Choose a video.","Pick Max height (original, 720p, 480p, 360p) and Video bitrate.","Run the tool and let the clip play through.","Download the result."],
 tips:["Try 480p at 1 Mbps first, which is the default."],
 traps:["Capture takes as long as the clip plays.","Output is WebM, or MP4 only where the browser supports it.","Quality drops one generation from the source."],
 cheat:[{t:"Bitrate options",c:["Option","Bitrate"],r:[["Gentler","2.5 Mbps"],["Default","1 Mbps"],["Small","500 kbps"],["Smallest","250 kbps"]]}],
 faq:[["Why does it take so long?","It records the video as it plays, so duration equals clip length."]],
 related:["video-convert","video-trim","video-size","video-studio"]
};

TOOL_DOCS["video-convert"]={
 lead:"Convert a video between WebM and MP4 by re-encoding through MediaRecorder. The output depends on your browser's encoders, and the tool reports the codec it actually used.",
 steps:["Choose a video.","Pick the Target format: WebM or MP4.","Run the tool and wait while it plays through.","Download the result."],
 tips:["WebM works in nearly every browser, MP4 only where the browser can encode it."],
 traps:["MP4 is available only in browsers that offer an MP4 MediaRecorder, such as Safari and newer Chrome.","Quality is one generation down, and time equals clip length."],
 cheat:[{t:"Target formats",c:["Format","Availability"],r:[["WebM (VP9 or VP8)","Almost every browser"],["MP4","Only where the browser can encode it"]]}],
 faq:[["Will it say which codec was used?","Yes, it reports the codec actually used."]],
 related:["video-compress","video-trim","video-studio","screen-recorder"]
};

TOOL_DOCS["video-trim"]={
 lead:"Cut a segment out of a video by re-encoding just that range through MediaRecorder. It is not frame accurate, with boundaries landing within about half a second.",
 steps:["Choose a video.","Set Start and End in seconds (blank End means to the end).","Run the tool.","Download the clip."],
 tips:["Use Video Studio if you want to scrub visually and set handles."],
 traps:["Cuts are only accurate to about half a second.","Output is WebM, or MP4 where available, one generation down in quality."],
 cheat:[{t:"Time inputs",c:["Wanted range","Start,End"],r:[["First 30 seconds","0, 30"],["From 1:00 to the end","60, blank"],["2:00 to 2:45","120, 165"]]}],
 faq:[["Is it lossless?","No, it is a re-encode."]],
 related:["video-studio","video-compress","video-crop","audio-trim"]
};

TOOL_DOCS["audio-pitch"]={
 lead:"Shift pitch by semitones while keeping duration. It resamples by the pitch ratio, then time-stretches back to the original length, locally with WebAudio.",
 steps:["Choose an audio file.","Pick a Pitch shift from minus 12 to plus 12 semitones.","Run the tool.","Download the WAV."],
 tips:["Small shifts of 1 to 3 semitones sound most natural."],
 traps:["Formants shift with the pitch, so large moves sound like a chipmunk or a baritone, which is expected.","Output is WAV."],
 cheat:[{t:"Semitone reference",c:["Shift","Meaning"],r:[["+12","One octave up"],["+7","Perfect fifth up"],["+2","Whole tone up"],["-12","One octave down"]]}],
 faq:[["Does the length change?","No, duration is kept."]],
 related:["audio-speed","audio-tempo-change","audio-tempo","audio-studio"]
};

TOOL_DOCS["audio-normalize"]={
 lead:"Normalise an audio file to a target level. Peak mode puts the loudest sample at a ceiling and RMS mode matches average power. It reports before and after peak and RMS in dB.",
 steps:["Choose an audio file.","Pick a Target: peak at -0.3, -1 or -3 dB, or RMS at -14 or -16 dB.","Run the tool.","Check the reported levels and download the WAV."],
 tips:["Peak -1 dB is a safe default. RMS -14 dB is a rough podcast-style level."],
 traps:["RMS targets can push peaks into clipping on dynamic recordings.","This is not broadcast LUFS loudness measurement."],
 cheat:[{t:"Targets",c:["Target","Use"],r:[["Peak -0.3 dB","Loud, still safe"],["Peak -1 dB","General purpose"],["Peak -3 dB","Gentle headroom"],["RMS -14 dB","Podcast-ish"],["RMS -16 dB","Quieter spoken word"]]}],
 faq:[["Peak or RMS?","Peak controls the loudest sample. RMS tracks perceived average level."]],
 related:["audio-volume","audio-studio","audio-merge","audio-inspect"]
};

TOOL_DOCS["spectrogram"]={
 lead:"View audio as a spectrogram using a 1024-point FFT with a Hann window. Frequency runs up the side, time across, and brightness shows energy. Export the view as PNG.",
 steps:["Choose an audio file.","Wait for the analysis to render.","Export the PNG if you need it."],
 tips:["Use it to spot noise bands, hum lines and cut-off frequencies in recordings."],
 traps:["Resolution is fixed by the FFT size, so fine time and frequency detail trade off."],
 cheat:[{t:"Reading a spectrogram",c:["Feature","Meaning"],r:[["Horizontal line","Steady tone or hum"],["Vertical streak","Click or transient"],["Hard cut-off at high frequency","Lossy compression low-pass"],["Bright low band","Bass or rumble"]]}],
 faq:[["Is audio uploaded?","No, analysis is local."]],
 related:["audio-waveform","audio-inspect","audio-studio","freq-sweep"]
};

TOOL_DOCS["ai-colorize"]={
 lead:"Colourise a black and white photo with a small on-device neural model, about 16 MB downloaded once. Results are plausible guesses, not the original colours.",
 steps:["Choose a photo.","Pick Colour strength: 0.7 subtle, 1.0 as predicted, or 1.3 vivid.","Run the tool and wait for the model on first use.","Download the result."],
 tips:["Try different strengths and compare."],
 traps:["Quality is well below large server colourisers.","Colours are muted on historical photos and are never the real originals."],
 cheat:[{t:"Strength",c:["Value","Look"],r:[["0.7","Subtle"],["1.0","As predicted"],["1.3","Vivid"]]}],
 faq:[["Is the photo uploaded?","No. The model is downloaded and the photo is processed locally."]],
 related:["ai-upscale","image-grayscale","img-effects","photo-editor"]
};

TOOL_DOCS["ppi-calc"]={
 lead:"Work out pixels per inch, pixel pitch and physical size of a screen from its resolution and diagonal.",
 steps:["Type resolution and diagonal inches, for example 1920x1080, 27.","Press Run.","Read PPI, pixel pitch and physical size."],
 tips:["Use PPI to compare monitor sharpness across sizes."],
 traps:["The input must be in the form WxH, inches. Other formats are rejected."],
 cheat:[{t:"PPI bands used by the tool",c:["PPI","Description"],r:[["400 and above","Phone-class sharpness"],["220 to 399","Retina-class at desktop distance"],["110 to 219","Standard desktop density"],["80 to 109","Low density"],["Below 80","Very low"]]}],
 faq:[["Formula?","PPI equals the diagonal in pixels divided by the diagonal in inches."]],
 related:["print-size","aspect","viewport-units","image-resize"]
};

TOOL_DOCS["passport-photo"]={
 lead:"Crop a portrait to a passport or ID photo size at 300 DPI. Zoom and slide until head and shoulders fill the frame, then download the JPEG.",
 steps:["Choose a photo.","Pick a Size: US or India, UK or EU, Canada or China.","Zoom and slide to frame the head and shoulders.","Download the JPEG."],
 tips:["Use a plain background and even light in the original photo."],
 traps:["Photo rules change by authority, so check the current specification before you submit.","The tool crops only. It does not change the background."],
 cheat:[{t:"Sizes offered",c:["Region","Size","Pixels"],r:[["US and India","2x2 in","600x600"],["UK and EU","35x45 mm","413x531"],["Canada","50x70 mm","591x827"],["China","33x48 mm","390x567"]]}],
 faq:[["Is the photo uploaded?","The tool crops on a local canvas."]],
 related:["img-crop","image-resize","print-size","ai-bgremove"]
};

TOOL_DOCS["svg-png"]={
 lead:"Rasterise SVG markup or a .svg file to PNG at a width you choose. The browser renders the vector, so edges stay crisp.",
 steps:["Choose an .svg file or paste markup into the box.","Pick Width (512, 1024, 2048 or 4096) and Background (transparent or white).","Press Render PNG and download."],
 tips:["Pick a width at or above the size you need so it does not have to be enlarged."],
 traps:["SVGs without width, height or viewBox may render at an unexpected size.","External fonts or images inside the SVG may not load."],
 cheat:[{t:"Width options",c:["Width","Typical use"],r:[["512","Small icon"],["1024","Default, slides"],["2048","Print and retina"],["4096","Large artwork"]]}],
 faq:[["Is transparency kept?","Yes when Background is Transparent."]],
 related:["svg-viewer","svg-optimizer","image-convert","favicon-set"]
};

TOOL_DOCS["whiteboard"]={
 lead:"A plain sketch pad with a pen, colours, an eraser and PNG export, for quick diagrams and working. Nothing is saved or uploaded.",
 steps:["Pick a Colour and Pen size.","Draw on the canvas, use Eraser to correct, or Clear to start over.","Press Download PNG."],
 tips:["Download before you close the tab because nothing is saved."],
 traps:["There is no undo, only eraser and clear.","The page does not store your drawing."],
 cheat:[{t:"Controls",c:["Control","Action"],r:[["Colour","Pen colour"],["Pen slider","1 to 20 px"],["Eraser","Erase strokes"],["Clear","Wipe canvas"],["Download PNG","Save image"]]}],
 faq:[["Can I load an image to mark up?","Not here. Use Photo Editor or Screenshot Studio."]],
 related:["photo-editor","screenshot-studio","img-caption"]
};

TOOL_DOCS["css-triangle"]={
 lead:"Create the CSS border-trick triangle. Choose direction, size and colour to get the snippet for carets, speech bubble tails and arrows.",
 steps:["Pick Direction: up, down, left or right.","Set Size (4 to 200 px) and Colour as hex.","Press Run and copy the CSS."],
 tips:["Place it with an ::after pseudo-element for tooltips and bubble tails."],
 traps:["The element must have zero width and height. The shape is made from borders.","Triangles made this way cannot hold a border or shadow of their own."],
 cheat:[{t:"Border trick",c:["Pointing","Coloured border"],r:[["Up","border-bottom"],["Down","border-top"],["Left","border-right"],["Right","border-left"]]}],
 faq:[["Is there a modern alternative?","clip-path polygons can also make triangles."]],
 related:["clip-path-gen","radius-gen","css-border-gen","svg-pattern"]
};

TOOL_DOCS["svg-pattern"]={
 lead:"Produce a repeating background pattern as inline SVG plus the CSS that tiles it: dots, grid or diagonal stripes, in your colours and size.",
 steps:["Choose a Pattern: dots, grid or diagonal stripes.","Set Tile size, Line or dot size and the two colours.","Press Run and copy the CSS."],
 tips:["Use a low-contrast pair of colours for subtle backgrounds."],
 traps:["Tile size is limited to 6 to 120 px and line size to 1 to 20 px.","Very high contrast patterns reduce text legibility."],
 cheat:[{t:"Patterns",c:["Pattern","Look"],r:[["Dots","Evenly spaced circles"],["Grid","Crossing lines"],["Diagonal stripes","45 degree lines"]]}],
 faq:[["Does it need an image file?","No, it embeds SVG in the CSS."]],
 related:["css-bg-gen","css-noise","gradient","svg-optimizer"]
};

TOOL_DOCS["base64-image"]={
 lead:"Turn a Base64 string or a full data URL back into an image file and download it, the reverse of Image to Base64.",
 steps:["Paste a Base64 string or a data: URL.","Press Run.","Download the image."],
 tips:["If the string has no data prefix the tool inspects the file signature to pick the type."],
 traps:["A truncated paste gives an invalid Base64 error.","Whitespace is stripped, but stray characters will break decoding."],
 cheat:[{t:"Common Base64 prefixes",c:["Starts with","Type"],r:[["iVBORw0KGgo","PNG"],["/9j/","JPEG"],["R0lGOD","GIF"],["UklGR","WebP"],["PHN2Zy","SVG text"]]}],
 faq:[["Where do I get Base64 from?","From JSON, CSS or logs, or from the Image to Base64 tool."]],
 related:["image-base64","image-convert","image-compress"]
};

TOOL_DOCS["image-watermark"]={
 lead:"Stamp text on a photo as a corner credit or a tiled proof pattern, drawn locally on a canvas. The original is untouched and the copy downloads as PNG.",
 steps:["Choose an image.","Enter Watermark text and pick Placement and Strength.","Run the tool.","Download the PNG."],
 tips:["Use the tiled placement for proofs and the corner for credits."],
 traps:["A corner watermark can be cropped out, so use tiling when protection matters.","Output is PNG, which can be larger than the original JPEG."],
 cheat:[{t:"Options",c:["Setting","Choices"],r:[["Placement","Bottom-right corner or tiled"],["Strength","25%, 45% or 70%"]]}],
 faq:[["Is the source file changed?","No, a new watermarked copy is generated."]],
 related:["image-compress","img-caption","img-border","image-resize"]
};

TOOL_DOCS["favicon-set"]={
 lead:"From one image, build a favicon kit as a ZIP: favicon.ico (16, 32, 48), PNG icons, apple-touch-icon, Android 192 and 512 icons, a web app manifest and the HTML snippet.",
 steps:["Choose a source image.","Run the tool. The image is centre-cropped to square.","Download the ZIP.","Copy the included HTML snippet into your page head."],
 tips:["Start with a square image of at least 512 by 512 px."],
 traps:["The centre crop can cut the edges of a wide logo, so pad it to square first.","Fine detail is lost at 16 px."],
 cheat:[{t:"Kit contents",c:["File","Use"],r:[["favicon.ico","Browser tab, 16, 32 and 48"],["apple-touch-icon","iOS home screen"],["192 and 512 PNG","Android and PWA"],["manifest","Web app metadata"]]}],
 faq:[["Do I need an SVG favicon too?","Optionally. Favicon SVG Generator makes a letter-based one."]],
 related:["favicon-svg","image-cropsquare","svg-png","image-resize"]
};

/* ---------- Image tools ---------- */
TOOL_DOCS["ocr-search-pdf"]={
 lead:"Make a scanned image or image-only PDF searchable. Each page is read with Tesseract and rebuilt as a PDF with an invisible text layer, so find, select and copy work.",
 steps:["Choose a scanned image or PDF (the first 5 pages of a PDF are used).","Run the tool and wait for the OCR language data on first use.","Download the searchable PDF."],
 tips:["Proofread important documents, because OCR mistakes become searchable mistakes."],
 traps:["Only the first 5 pages of a PDF are processed.","Poor scans and handwriting give weak results.","The page image is kept, so the file stays about as large as the scan."],
 cheat:[{t:"Scan quality guide",c:["Factor","Aim for"],r:[["Resolution","About 300 DPI"],["Contrast","Dark text, light paper"],["Skew","Straight, upright pages"]]}],
 faq:[["Do I get plain text instead?","Use OCR to extract text from an image or PDF."]],
 related:["ocr","ai-chatpdf","image-grayscale","image-rotate"]
};

TOOL_DOCS["color-ops"]={
 lead:"From one base colour, get a 10-step tint ramp toward white, a 10-step shade ramp toward black, the inverted colour, a desaturated version and the complement, each as HEX and RGB.",
 steps:["Enter a HEX colour such as #F2517C.","Choose an Operation: everything, tints, shades, invert, desaturate or complement.","Press Run and copy the values."],
 tips:["Use tints for backgrounds and shades for hover and pressed states."],
 traps:["Only HEX input is accepted, in 3 or 6 digits.","Tints and shades are mixes with white or black, not perceptually even steps."],
 cheat:[{t:"Operations",c:["Operation","Result"],r:[["Tints","Mix toward white"],["Shades","Mix toward black"],["Invert","255 minus each channel"],["Desaturate","Same lightness, less colour"],["Complement","Opposite hue"]]}],
 faq:[["Where do I get other formats?","Use Colour Converter for HSL, CMYK and OKLCH."]],
 related:["color-full","color-picker","random-color","colorblind-sim"]
};

TOOL_DOCS["css-bg-gen"]={
 lead:"Build a CSS background visually: a solid colour, a two-stop linear or radial gradient, or a dot or grid pattern made from layered gradients, with size, angle and repeat controls.",
 steps:["Pick a Type: solid, linear, radial, dots or grid.","Set Colour 1, Colour 2 and the size, angle or repeat options that appear.","Press Run and copy the declaration."],
 tips:["Pattern modes use gradient layers, so no image files are needed."],
 traps:["Linear and radial are two-stop only. Use the Gradient Generator for three stops.","Dense patterns behind text can hurt legibility."],
 cheat:[{t:"Type options",c:["Type","Output"],r:[["solid","background: colour"],["linear","linear-gradient(angle, c1, c2)"],["radial","radial-gradient(c1, c2)"],["dots","radial-gradient layer, repeated"],["grid","two linear-gradient layers"]]}],
 faq:[["How is this different from the gradient tool?","The Gradient Generator offers conic, three stops and presets. This one adds patterns and solid colour."]],
 related:["gradient","svg-pattern","css-noise","wallpaper-gen"]
};

TOOL_DOCS["css-border-gen"]={
 lead:"Dial in borders and the resize property: width, style, colour, per-corner radius, outline with offset, and resize of both, horizontal, vertical or none, as one snippet.",
 steps:["Set Border width, Style and colour.","Set the corner radii, outline and offset if needed.","Choose a resize value for textareas or panels.","Press Run and copy the snippet."],
 tips:["Use an outline with an offset for focus rings, because it does not change the layout."],
 traps:["resize only works on elements with overflow other than visible, such as textareas.","Border widths add to the box size unless box-sizing is border-box."],
 cheat:[{t:"Border styles",c:["Style","Look"],r:[["solid","Single line"],["dashed","Dashes"],["dotted","Dots"],["double","Two lines"],["groove, ridge, inset, outset","3D effects"]]},{t:"resize values",c:["Value","Allows"],r:[["both","Drag any direction"],["horizontal","Width only"],["vertical","Height only"],["none","No resizing"]]}],
 faq:[["Border or outline?","Borders take part in layout. Outlines are drawn outside and do not move other elements."]],
 related:["radius-gen","blob-css","button-css","css-triangle"]
};

TOOL_DOCS["image-ascii"]={
 lead:"Render an image as ASCII art. The picture is sampled down to character size and each cell's brightness maps to a character from a light to dark ramp.",
 steps:["Choose an image.","Pick the Art width in characters: 60, 90, 120 or 160.","Run the tool and copy or save the text."],
 tips:["High-contrast images with a clear subject work best."],
 traps:["Wider art gives more detail but needs a wide monospace view to display correctly.","Text pasted in a proportional font will look distorted."],
 cheat:[{t:"Width choices",c:["Characters","Result"],r:[["60","Compact, chunky"],["90","Balanced"],["120","Detailed"],["160","Fine"]]}],
 faq:[["Why does it look squashed?","Use a monospace font and a line height near 1 when displaying it."]],
 related:["image-pixelate","image-grayscale","img-effects","image-invert"]
};

TOOL_DOCS["image-blur"]={
 lead:"Blur a whole photo in the browser with a radius from a light soften to a heavy censor. It blurs every pixel, so for just a face or plate use the redaction studio.",
 steps:["Choose an image.","Pick a Blur radius: light 2, medium 8, heavy 18 or censor 36 px.","Run the tool and download the result."],
 tips:["Blur a copy and keep your original."],
 traps:["The whole image is blurred. It does not target one area.","A light blur is not a safe way to hide text."],
 cheat:[{t:"Radius options",c:["Option","Radius"],r:[["Light","2 px"],["Medium","8 px"],["Heavy","18 px"],["Censor","36 px"]]}],
 faq:[["How do I blur only a region?","Use Image Redaction Studio."]],
 related:["image-redaction-studio","image-pixelate","ai-faceblur","image-sharpen"]
};

TOOL_DOCS["image-pixelate"]={
 lead:"Pixelate an image into mosaic blocks, the censor effect for faces, plates and names. The whole image is pixelated, and you pick the block size.",
 steps:["Choose an image.","Pick a Block size: 8, 14, 24 or 40 px.","Run the tool and download the result."],
 tips:["Larger blocks hide more. Use the biggest that still suits the picture."],
 traps:["The whole image is affected, not one region.","Small blocks on large text can sometimes still be read."],
 cheat:[{t:"Block sizes",c:["Option","Block"],r:[["Small","8 px"],["Medium","14 px"],["Large","24 px"],["Huge","40 px"]]}],
 faq:[["Can I pixelate only one area?","Use Image Redaction Studio to draw a box over just one area."]],
 related:["image-redaction-studio","image-blur","ai-faceblur","image-ascii"]
};

TOOL_DOCS["image-sharpen"]={
 lead:"Apply a classic 3 by 3 sharpening convolution to make edges and text in screenshots crisper. The sharpened copy downloads as PNG.",
 steps:["Choose an image.","Run the tool.","Compare with the original and download the PNG."],
 tips:["Works best on screenshots and slightly soft images."],
 traps:["Sharpening cannot invent missing detail.","Pushing soft photos too far adds halos around edges."],
 cheat:[{t:"Sharpening kernel",c:["Row","Values"],r:[["Top","0  -1  0"],["Middle","-1  5  -1"],["Bottom","0  -1  0"]]}],
 faq:[["Is the original modified?","No, a sharpened copy is produced."]],
 related:["image-blur","img-effects","image-compress","ai-upscale"]
};

TOOL_DOCS["image-round-corners"]={
 lead:"Round an image's corners with a transparent mask for avatars, cards, app icons and thumbnails. The result is always a PNG with true transparency.",
 steps:["Choose an image.","Pick a Corner radius: 16, 40, 90 px or 50 percent for a circle or pill.","Run the tool and download the PNG."],
 tips:["Use 50 percent on a square image for a circle."],
 traps:["Output is PNG, so files can be larger than JPEG.","Pixel radii are relative to the image size, so large photos need larger values to look rounded."],
 cheat:[{t:"Radius options",c:["Option","Value"],r:[["Subtle","16 px"],["Rounded","40 px"],["Very round","90 px"],["Circle or pill","50%"]]}],
 faq:[["Is there a dedicated circle tool?","Yes, Circle Crop centre-crops to a square first."]],
 related:["img-circle","image-cropsquare","img-border","radius-gen"]
};

TOOL_DOCS["image-to-bmp"]={
 lead:"Convert an image to a true 24-bit uncompressed BMP file, written by the tool because canvas cannot encode BMP natively. For legacy software and embedded systems.",
 steps:["Choose an image.","Run the tool.","Download the .bmp file."],
 tips:["Resize first if the target system expects specific dimensions."],
 traps:["BMP is uncompressed, so files are very large.","Transparency is not kept in a 24-bit BMP."],
 cheat:[{t:"BMP file size",c:["Dimensions","Approx size"],r:[["640x480","about 0.9 MB"],["1920x1080","about 5.9 MB"],["Formula","width x height x 3 bytes"]]}],
 faq:[["Why use BMP at all?","Some old tools and devices accept only BMP."]],
 related:["image-convert","image-resize","image-compress","svg-png"]
};

TOOL_DOCS["image-splitter"]={
 lead:"Cut an image into a grid of tiles and download them as one ZIP of PNGs named by row and column. Useful for Instagram grids, print tiling and puzzles.",
 steps:["Choose an image.","Pick a Grid: 2x2, 3x3, 2x3 or 4x4.","Run the tool and download the ZIP."],
 tips:["Crop the image to match the grid proportions first so tiles are not distorted."],
 traps:["Tiles are PNG, so the ZIP can be large for big photos.","Uneven divisions can leave tiles one pixel different in size."],
 cheat:[{t:"Grid options",c:["Grid","Tiles"],r:[["2x2","4"],["3x3","9"],["2x3","6"],["4x4","16"]]}],
 faq:[["How are tiles named?","By row and column, as the description states."]],
 related:["img-crop","image-compress","contact-sheet","img-combine"]
};

TOOL_DOCS["img-crop"]={
 lead:"Crop an image to a chosen aspect ratio with a centred crop, or set a free region in percent of width and height. Drawn locally and the original is untouched.",
 steps:["Choose an image.","Pick an Aspect ratio (1:1, 4:5, 3:2, 16:9, 9:16 or 4:3) or Free region.","Set the crop size and position fields if needed.","Run the tool and download."],
 tips:["Use 4:5 for Instagram portrait and 9:16 for stories and reels."],
 traps:["Ratio mode crops from the centre, so adjust the position fields if the subject is off centre.","Cropped-away areas cannot be recovered from the output."],
 cheat:[{t:"Ratios offered",c:["Ratio","Use"],r:[["1:1","Square"],["4:5","Portrait post"],["3:2","Classic photo"],["16:9","Widescreen"],["9:16","Story or reel"],["4:3","Standard"]]}],
 faq:[["Is there a quick square option?","Yes, Crop Image to Square."]],
 related:["image-cropsquare","image-resize","img-circle","passport-photo"]
};

TOOL_DOCS["img-stripmeta"]={
 lead:"Remove EXIF, GPS and camera metadata by re-encoding the pixels, so the metadata blocks are not carried into the new file.",
 steps:["Choose a photo.","Pick Save as: JPG (smallest) or PNG (lossless, larger).","Run the tool and download the clean copy."],
 tips:["Strip metadata before posting photos that were taken at home or work."],
 traps:["Re-encoding as JPG applies lossy compression again at the chosen quality.","Visible content such as street signs in the image still shows location."],
 cheat:[{t:"Metadata that can be inside a photo",c:["Data","Risk"],r:[["GPS coordinates","Reveals location"],["Camera and lens","Device identification"],["Date and time","Timeline"],["Software","Editing history"]]}],
 faq:[["How do I check it worked?","The description suggests inspecting the file with an EXIF viewer before and after."]],
 related:["image-compress","image-redaction-studio","img-dimensions","image-convert"]
};

TOOL_DOCS["img-effects"]={
 lead:"Apply one of 21 effects on a local canvas, including film presets, sepia, duotone, posterize, threshold, emboss, edge detection, sketch, halftone, vignette, grain, blur, gamma, hue shift and solarize, with a strength slider.",
 steps:["Choose an image.","Pick an Effect.","Adjust Strength and any effect options.","Run the tool and download."],
 tips:["Lower the strength to get a subtle version of strong effects."],
 traps:["Some effects such as threshold and posterize remove detail permanently in the output.","Heavy grain and halftone can make files larger."],
 cheat:[{t:"Effect families",c:["Family","Examples"],r:[["Film presets","Noir, Warm, Matte"],["Tone and colour","Sepia, Duotone, Tint, Hue Shift, Gamma"],["Graphic","Posterize, Threshold, Halftone, Pencil Sketch"],["Edges","Emboss, Edge Detection"],["Texture","Vignette, Film Grain, Blur"]]}],
 faq:[["Can I combine effects?","Run again on the downloaded result to stack effects."]],
 related:["photo-editor","image-grayscale","image-invert","image-sharpen"]
};

TOOL_DOCS["img-cbsim"]={
 lead:"See an image the way a reader with colour-vision deficiency does. It simulates protanopia, deuteranopia, tritanopia, achromatopsia and anomalous variants using Brettel or Machado-style matrices.",
 steps:["Choose a photo, screenshot or chart.","Pick the Simulate type.","Run the tool and compare with the original."],
 tips:["Test charts and status colours. Add labels or patterns where colours merge."],
 traps:["It is a simulation, not a medical assessment.","Individuals vary, so treat the result as a guide."],
 cheat:[{t:"Types",c:["Type","Meaning"],r:[["Protanopia","No red"],["Deuteranopia","No green"],["Tritanopia","No blue"],["Achromatopsia","No colour"],["Protanomaly","Weak red"],["Deuteranomaly","Weak green"]]}],
 faq:[["Can I check single colours?","Use the HEX colour blindness simulator."]],
 related:["colorblind-sim","color-full","image-grayscale","color-picker"]
};

TOOL_DOCS["img-circle"]={
 lead:"Centre-crop an image to a square and cut it into a circle with a transparent surround, exported as PNG for avatars and profile photos.",
 steps:["Choose an image.","Run the tool.","Download the circular PNG."],
 tips:["Make sure the face or subject is near the centre before cropping."],
 traps:["The crop is always centred.","Output is PNG, so JPEG upload forms may flatten the transparent corners to a solid colour."],
 cheat:[{t:"Avatar sizes",c:["Use","Common size"],r:[["Profile photo","400x400"],["Small avatar","128x128"],["Large avatar","512x512"]]}],
 faq:[["Can I choose the crop position?","Use Image Cropper first, then Circle Crop."]],
 related:["image-round-corners","image-cropsquare","img-crop","image-resize"]
};

TOOL_DOCS["img-border"]={
 lead:"Put a photo in a frame with padding in a background colour, a solid border line and an optional soft shadow, exported as PNG.",
 steps:["Choose an image.","Set Padding (percent of width), Border width, Background colour and Border colour.","Tick the shadow option if you want one.","Run the tool and download."],
 tips:["Use generous padding with a white background for a clean gallery look."],
 traps:["The output is larger than the original because padding is added.","Padding is a percentage of the image width."],
 cheat:[{t:"Settings",c:["Field","Range"],r:[["Padding","0 to 30 percent"],["Border width","0 to 60 px"],["Colours","Any colour picker value"]]}],
 faq:[["Is the photo cropped?","No, the frame is added around it."]],
 related:["img-caption","img-winframe","device-mockup-studio","image-round-corners"]
};

TOOL_DOCS["img-caption"]={
 lead:"Add a caption bar above or below an image, with your text, bar colour and text colour. The picture is not drawn over, the bar is added around it.",
 steps:["Choose an image.","Enter Caption text and pick Bar position and colours.","Run the tool and download."],
 tips:["Keep the caption short so it fits on one line."],
 traps:["Long captions may be cut off or shrink to fit.","The image canvas gets taller, so the aspect ratio changes."],
 cheat:[{t:"Common uses",c:["Use","Caption idea"],r:[["Before and after","Before, original photo"],["Listing","Room name and size"],["Social post","Short quote or credit"]]}],
 faq:[["Can I put text on the picture?","Use Meme Generator or Image Watermark for text over the image."]],
 related:["meme-generator","image-watermark","img-border","img-combine"]
};

TOOL_DOCS["img-bgremove"]={
 lead:"Make a plain background transparent by colour key: sample the corner colour, or key white, green screen or blue screen, with tolerance for soft edges. It is chroma keying, not AI.",
 steps:["Choose an image.","Pick the Key colour: auto from corners, white, green, blue or custom.","Adjust Tolerance and any spill settings.","Run the tool and download the PNG."],
 tips:["Works best on logos, product shots and signatures on a plain backdrop."],
 traps:["Messy real-world backgrounds do not key out cleanly. Use AI Background Removal for those.","A high tolerance can eat into the subject."],
 cheat:[{t:"Key options",c:["Option","Best for"],r:[["Auto from corners","Plain studio backdrop"],["White","Logos and scans"],["Green or blue screen","Chroma key footage stills"],["Custom","Other solid colours"]]}],
 faq:[["Which tool for complex photos?","AI Background Removal in AI Tools."]],
 related:["ai-bgremove","img-sigextract","image-convert","ai-personseg"],
 compare:[["Stackpile vs remove.bg","vs-removebg"]]
};

TOOL_DOCS["img-sigextract"]={
 lead:"Lift a handwritten signature off a photo of paper. Pixels brighter than the threshold become transparent and the ink stays as dark pixels, giving a clean signature PNG.",
 steps:["Choose a photo of your signature on paper.","Adjust the Paper threshold (80 to 250, default 200).","Run the tool and download the PNG."],
 tips:["Photograph the signature flat, in good light, for the cleanest edge."],
 traps:["Raise the threshold if paper texture leaks in and lower it if faint strokes drop out.","Treat a signature image as sensitive and share it carefully."],
 cheat:[{t:"Threshold guide",c:["Symptom","Adjust"],r:[["Paper specks remain","Raise threshold"],["Thin strokes missing","Lower threshold"],["Grey halo","Retake the photo with even light"]]}],
 faq:[["Is the photo uploaded?","No, processing happens in the browser."]],
 related:["img-bgremove","image-grayscale","image-resize","img-crop"]
};

TOOL_DOCS["img-winframe"]={
 lead:"Place a screenshot in a macOS or Windows window frame with a title, for docs, changelogs and store listings. Drawn locally.",
 steps:["Choose a screenshot.","Pick a Frame style: macOS window or Windows window.","Enter the Window title.","Run the tool and download."],
 tips:["Use a short, realistic title such as the app or page name."],
 traps:["The frame adds height, so output dimensions change.","For phones, tablets and laptops use the Device Mockup Studio."],
 cheat:[{t:"Frame styles",c:["Style","Features"],r:[["macOS","Traffic-light buttons"],["Windows","Title bar and window controls"]]}],
 faq:[["Is there a browser frame?","Device Mockup Studio includes a browser window frame."]],
 related:["device-mockup-studio","screenshot-studio","img-border","image-resize"]
};

TOOL_DOCS["img-viewer"]={
 lead:"Open an image and look at it: zoom in and out, reset to fit and read its dimensions. The image is shown from your device only.",
 steps:["Choose an image file.","Zoom in and out to inspect detail.","Reset to fit when done."],
 tips:["Use it to check sharpness and text in a screenshot before sharing."],
 traps:["It only views the image. It does not edit or save changes."],
 cheat:[{t:"Related checks",c:["Need","Tool"],r:[["File size and megapixels","Image Dimensions and Details"],["Differences between versions","Image Compare"],["Edit the image","Photo Editor"]]}],
 faq:[["Is the image uploaded?","No, it is shown from your device."]],
 related:["img-dimensions","img-compare","photo-editor","image-compress"]
};

TOOL_DOCS["img-dimensions"]={
 lead:"Read an image's width, height, aspect ratio, megapixels, file size and format locally, the numbers that upload forms, ad specs and print briefs ask for.",
 steps:["Choose an image.","Read the details shown."],
 tips:["Use the ratio and pixel size to pick the right resize or crop next."],
 traps:["File size and format describe the file you picked, not what a platform will store after recompression."],
 cheat:[{t:"Megapixels",c:["Resolution","Megapixels"],r:[["1920x1080","2.1"],["4000x3000","12"],["6000x4000","24"]]}],
 faq:[["How is megapixel count calculated?","Width times height divided by one million."]],
 related:["img-viewer","print-size","aspect","image-resize"]
};

TOOL_DOCS["img-compare"]={
 lead:"Compare two versions of an image with a side-by-side composite, a difference view that highlights changes and the share of pixels that differ.",
 steps:["Choose two images, the original first and then the edited version.","Run the comparison.","Review the side-by-side and difference views."],
 tips:["Use images of the same dimensions for the cleanest difference view."],
 traps:["If sizes differ, the smaller image is scaled up to match, which can create false differences.","Select the original first so the order is correct."],
 cheat:[{t:"Reading the diff",c:["Appearance","Meaning"],r:[["Dark or black","No change"],["Bright pixels","Changed pixels"],["Scattered speckle","Compression or scaling noise"]]}],
 faq:[["Good for screenshots?","Yes, it quickly shows UI changes between two captures."]],
 related:["img-viewer","img-dimensions","image-compress","photo-editor"]
};

TOOL_DOCS["img-combine"]={
 lead:"Join images into one PNG side by side, stacked vertically for long screenshot stitching, or in a grid, with a gap and background colour.",
 steps:["Choose two or more images in the order wanted.","Pick a Layout: side by side, stacked or grid.","Set Gap (px) and Background.","Run the tool and download the PNG."],
 tips:["Resize images to a common width first for a tidy stack."],
 traps:["Images of different sizes leave uneven edges filled with the background colour.","Many large images create a very large PNG."],
 cheat:[{t:"Layouts",c:["Layout","Best for"],r:[["Side by side","Before and after"],["Stacked","Chat or page screenshot stitching"],["Grid","Collages and comparisons"]]}],
 faq:[["Is the gap adjustable?","Yes, 0 to 120 px."]],
 related:["contact-sheet","image-splitter","image-resize","img-caption"]
};

TOOL_DOCS["contact-sheet"]={
 lead:"Lay out many images in one captioned grid, each labelled with its file name, built locally as one PNG for review, print or picks.",
 steps:["Choose several images.","Pick Columns: 3, 4, 5 or 6.","Run the tool and download the sheet."],
 tips:["Use more columns for large sets so each thumbnail stays readable on the page."],
 traps:["Very large sets create a large PNG and may be slow.","Captions are the file names."],
 cheat:[{t:"Columns",c:["Columns","Use"],r:[["3","Fewer, larger previews"],["4","Default balance"],["5 to 6","Dense overview"]]}],
 faq:[["Can I make a video contact sheet?","Use Video Thumbnails Grid for frames from a video."]],
 related:["img-combine","video-thumbs","batch-image","image-splitter"]
};

TOOL_DOCS["batch-transform"]={
 lead:"Fix many images at once: rotate all, flip horizontally or vertically, and crop each to the same aspect ratio, then download as one ZIP.",
 steps:["Choose several images.","Set Rotate (none, 90, 180 or 270 clockwise), Flip and Crop to ratio.","Run the tool.","Download the ZIP."],
 tips:["Rotate and crop the whole folder in one pass instead of file by file."],
 traps:["Every file gets the same settings, so mixed orientations need separate runs.","Cropping removes content outside the chosen ratio."],
 cheat:[{t:"Options",c:["Setting","Choices"],r:[["Rotate","0, 90, 180, 270 clockwise"],["Flip","None, horizontal, vertical"],["Crop","Common aspect ratios"]]}],
 faq:[["For a single image?","Use Rotate Image 90 or Flip Image."]],
 related:["image-rotate","image-flip","batch-image","img-crop"]
};

TOOL_DOCS["gif-maker"]={
 lead:"Turn a sequence of images into an animated GIF. Pick frames in play order, set width and frame delay, and the tool's own encoder builds it locally.",
 steps:["Choose images in play order.","Set Width (40 to 1600 px) and Frame delay (100 ms to 1 s).","Run the tool.","Download the GIF."],
 tips:["Use images of the same size so frames line up."],
 traps:["GIF uses 256 colours, so photos can look banded.","Many large frames create a heavy file."],
 cheat:[{t:"Frame delay",c:["Delay","Rate"],r:[["100 ms","10 fps"],["200 ms","5 fps"],["500 ms","2 fps"],["1 s","1 fps"]]}],
 faq:[["From a video?","Use Video to GIF."]],
 related:["video-gif","gif-editor","image-resize","img-combine"]
};

TOOL_DOCS["wallpaper-gen"]={
 lead:"Generate a background image at a chosen size in two colours: mesh gradients, linear gradients, noise, dots, grids, stripes, waves and checks. Drawn on a local canvas and downloaded as PNG.",
 steps:["Pick a Size such as 1920x1080 or 1080x1920.","Choose a Style and your two colours.","Run the tool.","Download the PNG."],
 tips:["Use the 1200 by 630 size for link preview images."],
 traps:["Large sizes use more memory and take longer.","Busy styles behind text can hurt legibility."],
 cheat:[{t:"Sizes offered",c:["Size","Use"],r:[["1920x1080","Desktop or slide"],["1080x1920","Phone"],["2560x1440","QHD desktop"],["1200x630","Link preview"],["1080x1080","Square post"]]}],
 faq:[["Is it uploaded?","No, it is drawn locally."]],
 related:["css-bg-gen","gradient","svg-pattern","css-noise"]
};

TOOL_DOCS["audio-inspect"]={
 lead:"Report an audio file's format, duration, sample rate, channels, peak and RMS level and approximate bitrate, decoded locally with WebAudio so the numbers describe the real samples.",
 steps:["Choose an audio file.","Run the tool.","Read the details."],
 tips:["Check peak level before you normalise or boost volume."],
 traps:["Only files your browser can decode are supported.","Bitrate is approximate."],
 cheat:[{t:"Levels",c:["Reading","Meaning"],r:[["Peak near 0 dB","Little headroom, clipping risk"],["Peak -1 to -3 dB","Healthy headroom"],["RMS -16 to -14 dB","Typical podcast loudness"]]}],
 faq:[["Why decode it?","So the values reflect the audio itself, not the file extension."]],
 related:["audio-normalize","audio-volume","audio-waveform","spectrogram"]
};

/* ---------- Audio, video and design finishers ---------- */
TOOL_DOCS["audio-waveform"]={
 lead:"Render an audio file's waveform as a PNG, the shape of the sound from channel 1, drawn locally from the decoded samples.",
 steps:["Choose an audio file.","Run the tool.","Download the waveform PNG."],
 tips:["Use it for episode artwork, documentation or checking where the loud and quiet parts are."],
 traps:["Only channel 1 is drawn.","It shows amplitude over time, not frequency. Use the Spectrogram Viewer for that."],
 cheat:[{t:"Reading a waveform",c:["Shape","Meaning"],r:[["Flat line","Silence"],["Wide solid band","Loud or compressed audio"],["Sharp spikes","Transients such as claps"],["Clipped flat tops","Distortion"]]}],
 faq:[["Is the audio uploaded?","No, it is decoded and drawn locally."]],
 related:["spectrogram","audio-inspect","audio-studio","audio-silence"]
};

TOOL_DOCS["audio-tempo-change"]={
 lead:"Make audio faster or slower without changing pitch, using an overlap-add time stretch. Exported as WAV and processed locally.",
 steps:["Choose an audio file.","Pick a Tempo from 0.5x to 2x.","Run the tool.","Download the WAV."],
 tips:["Use 0.75x to practise along with fast speech or music."],
 traps:["Extreme stretching can add slight artefacts.","Output is WAV, so files are large."],
 cheat:[{t:"Tempo versus speed tool",c:["Tool","Pitch"],r:[["Change Tempo (this)","Stays the same"],["Audio Speed Changer","Changes with speed"],["Audio Pitch Changer","Changes, duration stays"]]}],
 faq:[["When should I use the speed changer instead?","When you want a tape-style effect where pitch moves with speed."]],
 related:["audio-speed","audio-pitch","audio-tempo","audio-studio"]
};

TOOL_DOCS["audio-silence"]={
 lead:"Cut dead air from a recording. Silences below a threshold that last longer than a minimum are removed, keeping a little padding so words are not clipped.",
 steps:["Choose an audio file.","Pick a Silence threshold: -35, -45 or -55 dB.","Set Minimum silence in seconds and the padding.","Run and download the WAV."],
 tips:["Start with -45 dB, which suits typical speech."],
 traps:["A threshold too high for a noisy room can cut quiet speech.","Removing all pauses makes speech sound rushed, so keep a little padding."],
 cheat:[{t:"Threshold choices",c:["Setting","Behaviour"],r:[["-35 dB","Roomy, catches quiet rooms"],["-45 dB","Typical speech"],["-55 dB","Strict, only true gaps"]]}],
 faq:[["Output format?","WAV."]],
 related:["audio-trim","audio-studio","audio-normalize","audio-waveform"]
};

TOOL_DOCS["audio-channels"]={
 lead:"Channel changes for an audio file: mix stereo to mono, duplicate mono to stereo, swap left and right, or keep only one channel. Exported as WAV.",
 steps:["Choose an audio file.","Pick an Operation.","Run the tool and download the WAV."],
 tips:["Mono halves the size of speech recordings."],
 traps:["Mixing to mono averages left and right, so out-of-phase material can partly cancel.","Keeping one channel discards the other."],
 cheat:[{t:"Operations",c:["Operation","Result"],r:[["Stereo to mono","Average of L and R"],["Mono to stereo","Duplicate to both sides"],["Swap","Left and right exchanged"],["Left or right only","One channel kept"]]}],
 faq:[["Why use mono?","Voice recordings, calls and podcasts rarely need stereo."]],
 related:["audio-towav","audio-merge","audio-inspect","audio-studio"]
};

TOOL_DOCS["audio-towav"]={
 lead:"Convert MP3, M4A, Ogg, FLAC or anything the browser can decode, including video files, to WAV, with an optional sample rate change.",
 steps:["Choose an audio or video file.","Pick a Sample rate: keep source, 48000, 44100, 22050 or 16000 Hz.","Run the tool and download the WAV."],
 tips:["16000 Hz mono-style speech audio is a common input for speech models."],
 traps:["WAV is uncompressed, so files are much larger than MP3.","Converting a lossy file to WAV does not restore lost quality."],
 cheat:[{t:"Sample rates",c:["Rate","Use"],r:[["48000 Hz","Video standard"],["44100 Hz","CD audio"],["22050 Hz","Lower quality audio"],["16000 Hz","Speech and machine learning"]]}],
 faq:[["Can it extract audio from video?","Yes in principle, it accepts video files too. Extract Audio from Video saves a WebM audio file."]],
 related:["video-extract-audio","audio-channels","audio-studio","audio-size"]
};

TOOL_DOCS["video-metadata"]={
 lead:"Read a video's duration, resolution, aspect ratio and file size, plus a preview frame from its first second, locally without uploading.",
 steps:["Choose a video.","Read the details and preview frame."],
 tips:["Check resolution and duration before trimming or converting."],
 traps:["The browser must be able to decode the video. Codec details are not listed."],
 cheat:[{t:"Common resolutions",c:["Name","Pixels"],r:[["720p","1280x720"],["1080p","1920x1080"],["1440p","2560x1440"],["4K UHD","3840x2160"]]}],
 faq:[["Does it show the codec?","The description lists duration, resolution, aspect ratio and file size."]],
 related:["video-size","video-frame","video-thumbs","video-studio"]
};

TOOL_DOCS["video-thumbs"]={
 lead:"Make a grid of evenly spaced thumbnails from across a video for choosing a moment, checking a render or building a preview sheet, exported as one PNG.",
 steps:["Choose a video.","Pick the number of Thumbnails: 6, 9, 12 or 16.","Run the tool and download the PNG."],
 tips:["Use 16 thumbnails for long videos."],
 traps:["Thumbnails are evenly spaced, so a short scene can be missed.","The video must be playable in your browser."],
 cheat:[{t:"Thumbnail counts",c:["Count","Layout use"],r:[["6","Quick overview"],["9","Default"],["12","Detailed"],["16","Storyboard"]]}],
 faq:[["Need one exact frame?","Use Video Frame Extractor."]],
 related:["video-frame","video-metadata","contact-sheet","video-studio"]
};

TOOL_DOCS["video-crop"]={
 lead:"Crop a video to 1:1, 9:16, 4:5 or 16:9 with a centred crop. It re-encodes in real time while the clip plays once, producing WebM or MP4 depending on the browser.",
 steps:["Choose a video.","Pick Crop to: square, 9:16, 4:5 or 16:9.","Run the tool and let it play through.","Download the result."],
 tips:["Use Video Studio if you need to draw the crop area yourself."],
 traps:["The crop is always centred.","Processing takes as long as the clip, and quality is one generation down."],
 cheat:[{t:"Ratios",c:["Ratio","Use"],r:[["1:1","Square posts"],["9:16","Reels, shorts"],["4:5","Feed portrait"],["16:9","Widescreen"]]}],
 faq:[["Output format?","WebM or MP4, whichever the browser can encode."]],
 related:["video-studio","video-trim","video-rotate","video-compress"]
};

TOOL_DOCS["video-rotate"]={
 lead:"Turn a sideways video upright by 90, 180 or 270 degrees, or mirror it horizontally or vertically. It re-encodes in real time while the clip plays once.",
 steps:["Choose a video.","Pick a Transform.","Run the tool and let it play through.","Download the result."],
 tips:["Pick 90 degrees clockwise for most phone clips that came out sideways."],
 traps:["Processing takes as long as the clip and quality drops one generation.","Output is WebM or MP4 depending on the browser."],
 cheat:[{t:"Transforms",c:["Option","Effect"],r:[["Rotate 90 clockwise","Quarter turn right"],["Rotate 180","Upside down"],["Rotate 270 clockwise","Quarter turn left"],["Flip horizontal","Mirror"],["Flip vertical","Upside-down mirror"]]}],
 faq:[["For still images?","Use Rotate Image 90."]],
 related:["video-crop","video-trim","image-rotate","video-convert"]
};

TOOL_DOCS["video-speed"]={
 lead:"Speed up or slow down a video, re-encoded in real time. Where supported the audio keeps its pitch, otherwise the sound shifts with the picture.",
 steps:["Choose a video.","Pick a Speed from 0.5x to 2x.","Run the tool and let it play through.","Download the result."],
 tips:["Use 2x for timelapse feel and 0.5x for slow motion."],
 traps:["Pitch preservation depends on browser support.","Capture time follows the clip length."],
 cheat:[{t:"Speeds",c:["Speed","Effect"],r:[["0.5x","Slow motion"],["0.75x","Slightly slow"],["1.5x","Faster"],["2x","Timelapse feel"]]}],
 faq:[["Does it change the length?","Yes. At 2x the video is half as long."]],
 related:["video-trim","video-compress","audio-speed","video-convert"]
};

TOOL_DOCS["video-mute"]={
 lead:"Make a silent copy of a video. The picture is re-encoded in real time with no audio track at all, which removes the sound rather than muting it.",
 steps:["Choose a video.","Run the tool and let it play through.","Download the silent video."],
 tips:["Useful for screen recordings and B-roll."],
 traps:["Processing takes as long as the clip, with quality one generation down.","The removed audio cannot be recovered from the output."],
 cheat:[{t:"Related options",c:["Need","Tool"],r:[["Keep only the sound","Extract Audio from Video"],["Silent copy","Remove Audio from Video"]]}],
 faq:[["Is it only muted?","No, the audio track is removed."]],
 related:["video-extract-audio","video-trim","video-compress","screen-recorder"]
};

TOOL_DOCS["video-extract-audio"]={
 lead:"Save a video's soundtrack on its own. The audio is captured while the clip plays once and saved as a WebM audio file.",
 steps:["Choose a video.","Run the tool and let it play through.","Download the WebM audio."],
 tips:["For WAV, run the result through Audio to WAV Converter."],
 traps:["Capture takes as long as the clip.","The output is WebM audio, not MP3."],
 cheat:[{t:"After extraction",c:["Goal","Next tool"],r:[["WAV file","Audio to WAV Converter"],["Trim the audio","Audio Trimmer"],["Transcribe","AI Speech to Text"]]}],
 faq:[["Is the video uploaded?","No, capture happens in the browser."]],
 related:["audio-towav","audio-trim","ai-whisper","video-mute"]
};

TOOL_DOCS["webcam-photo"]={
 lead:"Take a photo with your camera, with an optional 3 or 5 second countdown. The frame is captured on this device and downloaded as PNG, and nothing is streamed or uploaded.",
 steps:["Press Open camera and allow permission.","Choose a Countdown: none, 3 s or 5 s.","Press Take photo and download the PNG."],
 tips:["Face a light source for a clearer picture."],
 traps:["The browser asks for camera permission and nothing works without it.","Another app using the camera can block access."],
 cheat:[{t:"Options",c:["Setting","Choices"],r:[["Countdown","None, 3 s, 5 s"],["Output","PNG"]]}],
 faq:[["Is it uploaded?","No, the description says nothing is streamed or uploaded."]],
 related:["webcam-recorder","passport-photo","image-compress","photo-editor"]
};

TOOL_DOCS["webcam-recorder"]={
 lead:"Record video from your camera and microphone and save it as a WebM clip, recorded entirely on this device.",
 steps:["Press Open camera and allow camera and microphone permission.","Press Start recording.","Press Stop and save to download the WebM."],
 tips:["Do a short test clip to check light and sound."],
 traps:["Permissions are required for both camera and microphone.","WebM may need conversion for some editors."],
 cheat:[{t:"Next steps",c:["Goal","Tool"],r:[["Convert format","Video Converter"],["Cut the clip","Video Trimmer"],["Shrink the file","Video Compressor"]]}],
 faq:[["Does the recording leave my device?","No, the description says it stays on this device."]],
 related:["video-convert","video-trim","voice-recorder","screen-recorder"]
};

TOOL_DOCS["freq-sweep"]={
 lead:"Generate a tone that glides from a low to a high frequency, for testing speakers and headphones, finding room rattles and checking your hearing range. Rendered locally to a WAV file.",
 steps:["Set Start (Hz), End (Hz) and Duration (1 to 60 seconds).","Choose a Waveform: sine or triangle.","Run the tool and download the WAV."],
 tips:["Keep the volume low and raise it slowly."],
 traps:["Very high or low frequencies can be loud or damage small speakers.","Defaults run 20 Hz to 16000 Hz over 10 seconds."],
 cheat:[{t:"Frequency ranges",c:["Range","Typical"],r:[["20 to 60 Hz","Sub bass"],["60 to 250 Hz","Bass"],["250 Hz to 2 kHz","Mids"],["2 to 6 kHz","Presence"],["6 to 20 kHz","Treble and air"]]}],
 faq:[["Hear a single tone instead?","Use the Tone Generator."]],
 related:["tone-generator","dtmf-audio","spectrogram","audio-studio"]
};

TOOL_DOCS["dtmf-audio"]={
 lead:"Type keypad characters and get a WAV of the real dual tones, 120 ms per digit with short gaps. It is the audible companion to the DTMF Tone Chart.",
 steps:["Type digits using 0 to 9, *, # and A to D (up to 64 characters).","Press Run.","Play or download the WAV."],
 tips:["Check the frequency pairs in the chart tool first."],
 traps:["Other characters cause an error.","Longer than 64 characters is rejected."],
 cheat:[{t:"Tone timing",c:["Item","Value"],r:[["Tone length","120 ms per digit"],["Gap","short pause between digits"],["Sample rate","44100 Hz"]]}],
 faq:[["Where are the frequencies listed?","In the DTMF Tone Chart."]],
 related:["dtmf-chart","tone-generator","freq-sweep","audio-inspect"]
};

TOOL_DOCS["font-pairing"]={
 lead:"Get heading and body font pairings with ready CSS. Type a mood such as modern, editorial, playful, serious, technical or warm, or leave it empty to see everything.",
 steps:["Type a mood, or leave the box empty.","Press Run.","Copy the CSS for the pairing you like."],
 tips:["Pairings use widely available font stacks, so the CSS drops straight into a project."],
 traps:["Named fonts must be loaded or self-hosted for the first choice to appear.","An unknown mood word may return no match."],
 cheat:[{t:"Mood words",c:["Mood","Feel"],r:[["modern","Clean, product UI"],["editorial","Serif magazine feel"],["playful","Friendly, rounded"],["serious","Formal"],["technical","Monospace touches"],["warm","Soft, inviting"]]}],
 faq:[["Is a second font always needed?","No. One family in two weights is a valid pairing, as the modern option shows."]],
 related:["font-stack","font-preview","text-shadow-gen","color-picker"]
};

TOOL_DOCS["font-preview"]={
 lead:"Preview a font file (TTF, OTF, WOFF or WOFF2) before you install or ship it. It loads in this tab only and shows a specimen with alphabet, figures and headlines at several sizes.",
 steps:["Choose a font file.","Review the specimen text at each size."],
 tips:["Check numbers, punctuation and accented characters you will actually use."],
 traps:["Previewing does not install the font or check its licence.","A corrupt font file may fail to load."],
 cheat:[{t:"Font file types",c:["Format","Use"],r:[["TTF","Desktop, widely compatible"],["OTF","Desktop, OpenType features"],["WOFF","Web, compressed"],["WOFF2","Web, best compression"]]}],
 faq:[["Is the font uploaded?","No, it is loaded locally in the tab."]],
 related:["font-pairing","font-stack","text-shadow-gen","svg-viewer"]
};

TOOL_DOCS["svg-viewer"]={
 lead:"Paste an SVG to see it rendered with scripts and event handlers stripped, along with its viewBox, dimensions, element counts and file size.",
 steps:["Paste SVG markup.","Press Run.","Read the preview and the details."],
 tips:["Use it to check an icon or illustration someone sent you."],
 traps:["Input must contain an <svg> element.","Scripts and event handlers are removed in the preview, so behaviour may differ from the original."],
 cheat:[{t:"SVG attributes",c:["Attribute","Meaning"],r:[["viewBox","Internal coordinate system: minX minY width height"],["width and height","Rendered size"],["xmlns","Required namespace for standalone SVG"]]}],
 faq:[["Can I shrink it?","Use SVG Optimizer for a basic clean-up."]],
 related:["svg-optimizer","svg-png","favicon-svg","svg-pattern"]
};

TOOL_DOCS["neumorphism"]={
 lead:"Generate soft-UI surfaces from a base colour: flat, concave, convex and pressed variants as CSS, using a dark and a light shadow computed from your colour, with a live preview.",
 steps:["Pick the Surface colour.","Set Shadow distance and Corner radius.","Press Run and copy the CSS for the variant you want."],
 tips:["Use a mid-tone surface colour, since both shadows need room to show."],
 traps:["Neumorphism has low contrast, so controls can be hard to see for some users.","Pure white or black surfaces cannot show both shadows."],
 cheat:[{t:"Variants",c:["Variant","Look"],r:[["Flat","Raised, even surface"],["Concave","Dips inward"],["Convex","Domes outward"],["Pressed","Inset, as if pushed in"]]}],
 faq:[["Is it accessible?","Not by default. Add clear borders or labels for important controls."]],
 related:["glass-css","neobrutalism","button-css","text-shadow-gen"]
};

TOOL_DOCS["neobrutalism"]={
 lead:"Generate neo-brutalist CSS for cards, buttons and inputs: thick borders and hard shadows, with hover and active states that press the shadow down.",
 steps:["Pick an Accent colour.","Set Shadow offset and Border width.","Press Run and copy the CSS."],
 tips:["Keep colours bold and text high contrast."],
 traps:["Large shadow offsets can overlap neighbouring elements, so leave spacing.","Check keyboard focus states when you adapt the CSS."],
 cheat:[{t:"Core properties",c:["Property","Typical"],r:[["border","2px solid #000"],["box-shadow","5px 5px 0 #000"],["hover","translate by the offset, shadow to 0"],["radius","Small or zero"]]}],
 faq:[["What is the style?","Thick outlines, solid offset shadows and flat saturated colour."]],
 related:["neumorphism","glass-css","button-css","css-border-gen"]
};

TOOL_DOCS["css-noise"]={
 lead:"Create a film-grain texture in pure CSS using a small inline SVG turbulence tile, with no image file to host.",
 steps:["Set Opacity (0.05 to 1) and Tile size (60 to 400 px).","Press Run.","Copy the snippet onto any element."],
 tips:["Keep opacity low, about 0.05 to 0.15 in practice, on top of a gradient for a subtle grain."],
 traps:["Heavy noise over text reduces legibility.","Big areas of turbulence can cost rendering performance on weak devices."],
 cheat:[{t:"Inputs",c:["Field","Range"],r:[["Opacity","0.05 to 1"],["Tile size","60 to 400 px"]]}],
 faq:[["Why SVG?","feTurbulence generates the noise, so no PNG file is needed."]],
 related:["css-bg-gen","svg-pattern","wallpaper-gen","gradient"]
};

TOOL_DOCS["color-picker"]={
 lead:"A visual colour workbench: drag on the saturation and hue controls or type HEX, RGB or HSL. It shows HEX, RGB, HSL, HSV, CMYK and CSS, plus harmonies and WCAG contrast ratios against black and white.",
 steps:["Drag on the colour square and hue strip, or type a value.","Read every format as it updates and copy the one you need.","Tap a harmony swatch to load it.","Check the contrast ratios against black and white."],
 tips:["Use the contrast readout to pick text colours before you commit to a palette."],
 traps:["Contrast ratios are shown against black and white only.","CMYK is a mathematical conversion, so printed colour can differ."],
 cheat:[{t:"WCAG contrast targets",c:["Level","Normal text","Large text"],r:[["AA","4.5:1","3:1"],["AAA","7:1","4.5:1"]]},{t:"Harmonies",c:["Harmony","Relation"],r:[["Complementary","Opposite on the wheel"],["Analogous","Neighbours"],["Triadic","Three evenly spaced"]]}],
 faq:[["Where can I get OKLCH?","Colour Converter Full outputs OKLCH."]],
 related:["color-full","color-ops","colorblind-sim","random-color","gradient"]
};

TOOL_DOCS["ai-chatpdf-key"]={
 lead:"Chat with up to 5 PDFs (or text/Markdown files) using your own API key. Text is extracted on your device first; answers cite pages like [p.3].",
 steps:["Add the document — extraction happens on this device, before any key is needed.","Choose a provider and model; add your key in AI Settings if needed (session-only by default).","Ask a question, or tap a suggested one. Follow-ups keep the conversation.","For large documents, check the disclosure line: it names which pages are being sent.","Use Clear chat to start over; the document stays loaded."],
 tips:["Name a topic in your question to steer which pages of a large document are sent.","If the model accepts PDFs, the optional send-the-PDF-itself toggle can help with tables and layout.","Sends over roughly 20,000 tokens ask for confirmation first."],
 traps:["Scanned PDFs with no text layer extract nothing — run OCR first, or send the PDF itself to a model that accepts PDFs.","Answers can only use the pages sent; a not-in-the-document reply may mean the relevant page was not picked.","Your content goes to the provider you choose, whose terms apply. Stackpile never sees your key or document."],
 faq:[["Does Stackpile see my document?","No. Extraction is local, and sending goes directly from your browser to your chosen provider with your key."],["What if I have no API key?","Use the on-device Chat with PDF tool, which runs entirely on your device."]],
 related:["ai-chatpdf","ai-settings","ai-summarize-key"]
};
TOOL_DOCS["ai-summarize-key"]={
 lead:"Summarise a long document with your own API key: Quick, Standard, Detailed or Bullets, with key points and compression stats.",
 steps:["Paste text or load a PDF, TXT or Markdown file — PDF text is extracted on this device.","Pick a style and length.","Choose a provider and model; add your key in AI Settings if needed (session-only by default).","Press Summarise. Very long documents are read chunk by chunk, then combined.","Read the Summary, Key points and Original stats tabs; copy or download the result."],
 tips:["Detailed preserves caveats and conditions; Quick is gist-only.","Check the token estimate before running — sends over roughly 20,000 tokens ask for confirmation."],
 traps:["Summaries can distort numbers and names — check anything you quote against the original.","Each chunk of a long document is a separate provider call on your key.","Your content goes to the provider you choose, whose terms apply. Stackpile never sees your key or document."],
 faq:[["Does Stackpile see my document?","No. Extraction is local, and sending goes directly from your browser to your chosen provider with your key."],["What if I have no API key?","Use the on-device AI Summarisation tool, which runs entirely on your device."]],
 related:["ai-summarize","ai-settings","ai-chatpdf-key"]
};
TOOL_DOCS["ai-translate-key"]={
 lead:"Translate long text with your own API key. Paste or load a TXT, Markdown or PDF file, choose the target language, and the translation streams back side by side with the original.",
 steps:["Paste the text, or load a TXT, Markdown or PDF file (it is read on this device first).","Choose the language to translate into; the source language is detected automatically.","Pick a tone, and add any glossary terms that must stay exactly as-is.","Add your API key in AI Settings if you have not already, then press Translate with my key.","Copy or download the translation."],
 tips:["Long documents are split at paragraph boundaries and translated part by part, so paragraph order and formatting are preserved.","Use the glossary for product names, people's names and technical terms you do not want translated.","For short text with nothing leaving the device, the on-device translator works offline with no key."],
 traps:["Your text is sent to the provider you choose, using your key, and counts against that provider's quota or bill. Very long documents ask you to confirm before sending.","Machine translation can still make mistakes on idioms, names and domain terms. Check important documents against the original.","A scanned PDF has no text layer, so nothing can be extracted until it is OCR'd."],
 cheat:[{t:"Where things go",c:["Item","Where it lives"],r:[["Your file before you press Translate","This device only"],["Your text after you press Translate","Directly from your browser to your chosen provider"],["Your API key or text at Stackpile","Never sent there"]]}],
 faq:[["Does Stackpile see my text or key?","No. The browser calls the provider directly with your key, and the key is stored only in this browser."],["Which languages are supported?","Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Urdu, English and major world languages including Spanish, French, German, Arabic, Japanese, Korean and Chinese."]],
 related:["ai-translate","ai-settings","ai-chat"]
};
TOOL_DOCS["ai-rewrite-key"]={
 lead:"Proofread or rewrite text with your own API key. Choose a mode and spelling, and get the rewritten text side by side with the original, a summary of what changed, and before/after readability stats.",
 steps:["Paste the text, or load a TXT, Markdown or PDF file (it is read on this device first).","Choose a mode: Proofread only, Clearer, Shorter, Formal, Friendly or Simplify.","Choose British or American spelling, or keep the original.","Add your API key in AI Settings if you have not already, then press Rewrite with my key.","Read the change summary and word-by-word changes, then copy or download the rewritten text."],
 tips:["Proofread only fixes spelling, grammar and punctuation without rephrasing, so it is the safest mode for text that must keep your voice.","The readability stats are counted on this device; shorter average sentences usually read more easily.","There is no on-device rewrite tool yet; AI Local Chat runs on-device with no key and can draft rewrites."],
 traps:["Your text is sent to the provider you choose, using your key, and counts against that provider's quota or bill. Very long documents ask you to confirm before sending.","A rewrite can change nuance. Always compare against the original before sending anything important.","A scanned PDF has no text layer, so nothing can be extracted until it is OCR'd."],
 cheat:[{t:"Modes",c:["Mode","Behaviour"],r:[["Proofread only","Fixes errors, does not rephrase"],["Clearer","Untangles confusing sentences"],["Shorter","Cuts filler, keeps every point"],["Formal","Professional tone, no contractions"],["Friendly","Warm, conversational tone"],["Simplify","Short sentences, everyday words"]]}],
 faq:[["Does Stackpile see my text or key?","No. The browser calls the provider directly with your key, and the key is stored only in this browser."],["Will it change my facts or numbers?","It is instructed to preserve numbers, dates and names exactly, but check the result against the original before relying on it."]],
 related:["ai-settings","ai-chat","ai-translate-key"]
};
TOOL_DOCS["ai-extract-key"]={
 lead:"Turn documents into structured JSON or CSV with your own AI API key. Fields you define, strict JSON back, parsed and checked on your device.",
 steps:["Paste text or load PDF/TXT/MD/CSV files; text is extracted on your device.","Pick a preset (Invoice, Receipt, Contact, Job posting) or build your own field list with types.","Choose JSON or CSV output.","Pick a provider and model, add your key in AI Settings if needed, and press Extract.","Check the table against the original, then copy or download .json / .csv."],
 tips:["Each document is one request on your key, sent one at a time; batch a folder of invoices into one table.","Null means the value was not found, not zero."],
 traps:["Scanned PDFs with no text layer cannot be read here; use the vision tool or OCR first.","The model can misread values; warnings flag conversions, but always check totals and dates.","A reply that is not valid JSON is shown raw and never turned into invented data."],
 cheat:[{t:"Field types",c:["Type","JSON value"],r:[["Text","string or null"],["Number","number, no currency symbol"],["Date","YYYY-MM-DD or null"],["Yes / No","true / false / null"],["List of text","array of strings"]]}],
 faq:[["Does Stackpile see my documents?","No. Text is extracted on your device, then sent from your browser directly to the provider you choose with your key."],["What if I do not want an API key?","Use the on-device Invoice, Receipt & Statement Data Extractor, which needs no key."]],
 related:["doc-data-extractor","ai-settings","ai-vision-key"]
};
TOOL_DOCS["ai-vision-key"]={
 lead:"Describe images, write alt text, read text or charts, or ask questions about an image, using your own AI API key.",
 steps:["Load up to 5 images.","Choose Describe, Alt text, Read text, Read chart / table, or Ask about image.","Pick a provider and a model marked as supporting images; add your key in AI Settings if needed.","Press Run and check each result against the original image.","Copy a single result, or copy/download all results."],
 tips:["Alt text has short, medium and long length options.","Read chart / table returns a markdown table you can paste into docs or spreadsheets."],
 traps:["Images are re-encoded on your device before sending, which removes EXIF photo metadata such as location.","If the selected model does not support images you are warned before sending; custom model IDs cannot be verified.","OCR and chart values can be misread; check numbers against the original."],
 cheat:[{t:"Modes",c:["Mode","Output"],r:[["Describe","Detailed factual description"],["Alt text","Screen-reader text, 3 lengths"],["Read text","Transcription preserving layout"],["Read chart / table","Markdown table of the data"],["Ask","Answer from what is visible"]]}],
 faq:[["Does Stackpile see my images?","No. Each image is re-encoded on your device, then sent from your browser directly to the provider you choose with your key."],["What if I do not want an API key?","Use on-device AI Image Captioning or OCR, which need no key."]],
 related:["ai-caption","ocr","ai-settings"]
};
TOOL_DOCS["ai-sheet-key"]={
 lead:"Ask questions about a spreadsheet with your own API key. The file is parsed on your device; by default only the headers, column stats, total row count and a small sample of rows go to your provider — never the full file.",
 steps:["Load a CSV, TSV or XLSX file, or paste CSV/TSV (first row = headers). Pick the worksheet if the workbook has several.","Check the shape: rows, columns, each column's type, distinct and blank counts, and the preview.","Type your question and choose how many sample rows to send (10, 20 or 50, evenly spaced).","Read the disclosure panel — it lists exactly what will be sent, with a rough token estimate.","Choose your provider and key below, then press Ask with my key. If the answer contains a table, download it as CSV."],
 tips:["For a small sheet (up to 500 rows) you can tick Send all rows — you will see the token estimate and must confirm before anything is sent.","Prefer nothing leaves this device? CSV Studio explores spreadsheets fully on-device."],
 traps:["With a sample, the model cannot know exact full-file totals — it is instructed to say so and label estimates. Send all rows (small sheets) or compute exact figures in CSV Studio.","Sample rows are real data sent to your provider. Do not ask about sheets containing secrets you would not paste into that provider.","Column stats (min, max, average, distinct counts) are sent even when only a sample of rows is."],
 cheat:[{t:"What is sent",c:["Item","Default","Send-all opt-in"],r:[["Headers + column stats","Yes","Yes"],["Total row count","Yes","Yes"],["Data rows","Sample of 10/20/50","All rows (≤500)"],["The file itself","Never","Never"]]}],
 faq:[["Does Stackpile see my spreadsheet or key?","No. The file is parsed in your browser and the disclosed sample goes directly to the provider you choose, with your key."],["Why is the total only an estimate?","Because only a sample was sent. The model is told to label estimates; exact totals need all rows sent or an on-device calculation."]],
 related:["csv-studio","ai-settings","ai-code-key"]};
TOOL_DOCS["ai-code-key"]={
 lead:"Explain, fix, write, optimise or convert code and SQL with your own API key, including Postgres, MySQL, SQLite, Snowflake and BigQuery dialects. Code is sent as text to your provider and is never executed here.",
 steps:["Pick a mode: Explain, Fix error, Write from description, Optimise, or Convert dialect / language.","Paste your code or SQL, or load a text file. For Write mode, describe what you want instead.","For Fix error, paste the exact error message. For SQL, add the schema/context (tables, columns, keys).","Read the disclosure panel — it lists exactly what will be sent, with a rough token estimate.","Choose your provider and key below, then press Run with my key. Copy the code block, and read the explanation separately."],
 tips:["A schema makes generated SQL far more accurate — without one the model must state its assumptions.","Prefer nothing leaves this device? The on-device AI Code Helper runs a small model in your tab and needs no key (desktop-first)."],
 traps:["Returned code is a draft: it has not been run or tested. Review and test it before using it anywhere real.","Do not paste secrets, credentials or production data into code you send to a provider.","Convert mode preserves behaviour as far as the model can tell — check dialect-specific functions, date handling and NULL semantics yourself."],
 cheat:[{t:"Modes",c:["Mode","Needs"],r:[["Explain","Code"],["Fix error","Code + error message"],["Write from description","Description (+ schema for SQL)"],["Optimise","Code (+ schema helps)"],["Convert","Code + from/to language or dialect"]]}],
 faq:[["Is my code executed?","No. It is sent as text to your chosen provider and the reply is shown as text. Nothing runs here."],["Does Stackpile see my code or key?","No. Your browser calls the provider directly with your key."]],
 related:["ai-code","ai-settings","ai-sheet-key"]};

TOOL_DOCS["handwriting-pdf"]={
 lead:"Turn photos or scans of handwriting into a clean typed PDF: OCR reads each page on this device, you check and fix the recognised text, then it is typeset with a title and date. Photos and text are never uploaded.",
 steps:["Add a photo or scan of each handwritten page, or a PDF whose pages hold the writing.","Pick the writing language — the engine cannot reliably auto-detect it — and press Read handwriting. First use downloads the OCR engine and language data once.","Check every page's recognised text against the original and fix mistakes in the editable boxes.","Add a title and date, pick a font size and A4 or Letter, then build the typed PDF or download the .txt."],
 tips:["Straight-on, well-lit photos with dark ink on plain paper read best.","Neat separated letters read far better than fast joined cursive.","Names and numbers are misread most — check those twice."],
 traps:["Handwriting OCR is imperfect; the PDF is typeset from exactly what the checked boxes say, errors included if you miss them.","For scripts such as Hindi, Tamil or Telugu the PDF pages are drawn as images so the letters show correctly, so that PDF text is not selectable — the .txt keeps the real characters.","A PDF input reads its first 10 pages; split longer PDFs to read the rest in batches."],
 faq:[["Are my photos uploaded?","No. Reading and typesetting run in this tab; only the OCR engine and language data download, once, on first use."],["What if nothing is recognised?","Check the language matches the writing and retake a sharper photo, or type the text into the boxes yourself and still make the PDF."]],
 related:["scan-pdf","ocr","ocr-search-pdf","pdf-compress","pdf-protect"]};
TOOL_DOCS["thumbnail-outline"]={
 lead:"Remove an image background on this device and draw a bold coloured outline around the subject, thumbnail-style, with an optional text label. Export PNG at original size or 1280×720.",
 steps:["Add an image. Nothing downloads yet.","Press the button to download the 4.6 MB background-removal model (once) and remove the background — or use an already-transparent PNG with no download.","Set outline thickness and colour, pick a transparent or solid background, and add an optional label; the preview updates live.","Export PNG at original size or at 1280×720 thumbnail size."],
 tips:["A thick bright outline on a contrasting solid background reads best at small thumbnail sizes.","Already have a transparent cut-out? Bring it here and skip the model download entirely."],
 traps:["The model downloads only when you press the button that says so — never on opening the tool.","Edges are only as clean as a 4.6 MB model can make them: hair and fur will fringe, and busy backgrounds can confuse it.","A transparent-background 1280×720 export stays transparent; pick a solid colour if the thumbnail needs one."],
 faq:[["Is my photo uploaded?","No. Background removal and outlining run in this tab; only the model downloads, once, when you ask."],["What if the model cannot download?","The tool says so and points you at AI Background Removal for the plain cut-out; it never fakes an outline around the whole picture."]],
 related:["ai-bgremove","img-border","image-resize"]};
TOOL_DOCS["auto-redact-pii"]={
 lead:"Scan a PDF's text layer for personal-data patterns, review every find with checkboxes and a highlighted page preview, then redact the ticked items for real. Pages with redactions are rebuilt as 200 DPI pictures with black boxes burned in, so the text is removed from the file rather than covered; untouched pages are copied unchanged. Everything runs in this tab and nothing is uploaded.",
 steps:["Choose a PDF — it is scanned on this device.","Review the finds grouped by type; untick anything that should stay.","Check the page preview: pink highlights will be blacked out, dashed outlines stay.","Press Redact ticked items & download, then read the copy yourself before sharing."],
 tips:["Aadhaar finds pass the Verhoeff checksum and card finds pass Luhn, so random digit strings are not flagged.","Untouched pages keep selectable text — only pages with redactions become pictures."],
 traps:["Pattern matching cannot see names, postal addresses, unformatted account numbers or anything said in words — a clean scan is not a guarantee.","A date is only flagged when labelled as a date of birth; passport-like numbers can be other ID numbers, so use the review step.","Scanned PDFs have no text layer to scan — run OCR → Searchable PDF first, then scan the OCR copy.","If the same value also appears on a page you left untouched, the tool warns that it still appears in the copy — tick every occurrence."],
 faq:[["Is the redacted text really gone?","Yes. Pages with redactions are rebuilt as pictures with the boxes burned in, and the tool checks the output bytes for the ticked text before offering the download. The cost is that nothing on those pages stays selectable or searchable."],["Does my PDF get uploaded?","No. The scan, preview and redaction all run in this tab."]],
 related:["pdf-secure-redact","pdf-redact","pdf-sanitize","ocr-search-pdf"]};

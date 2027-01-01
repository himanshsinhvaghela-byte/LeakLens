// Hindi, Marathi and Gujarati for the main labels. Only whole, known sentences are replaced,
// so words from your statement are left as they are. Only the language choice is saved.
(function () {
  const WORDS = {"Cost per month":["हर महीने की लागत","दरमहा खर्च","દર મહિને ખર્ચ"],"Tick payments in Savings":["बचत पेज पर भुगतान टिक करें","बचत पानावर देयके निवडा","બચત પેજ પર ચુકવણી ટિક કરો"],"Expected in the 31 days after your statement ends":["स्टेटमेंट खत्म होने के बाद के 31 दिनों में अपेक्षित","स्टेटमेंट संपल्यानंतरच्या 31 दिवसांत अपेक्षित","સ્ટેટમેન્ટ પૂરું થયા પછીના 31 દિવસમાં અપેક્ષિત"],"A report or reminder file holds your financial details. A calendar may copy reminders to your online account.":["रिपोर्ट या रिमाइंडर फ़ाइल में आपकी पैसों की जानकारी होती है। कैलेंडर रिमाइंडर को आपके ऑनलाइन खाते में कॉपी कर सकता है।","अहवाल किंवा स्मरणपत्र फाइलमध्ये तुमची आर्थिक माहिती असते. कॅलेंडर स्मरणपत्रे तुमच्या ऑनलाइन खात्यात कॉपी करू शकते.","રિપોર્ટ કે રિમાઇન્ડર ફાઇલમાં તમારી નાણાકીય વિગત હોય છે. કૅલેન્ડર રિમાઇન્ડર તમારા ઑનલાઇન ખાતામાં કૉપિ કરી શકે છે."],"Dashboard":["डैशबोर्ड","डॅशबोर्ड","ડેશબોર્ડ"],
"Subscriptions":["सब्सक्रिप्शन","सबस्क्रिप्शन","સબ્સ્ક્રિપ્શન"],
"Spending Analysis":["खर्च विश्लेषण","खर्च विश्लेषण","ખર્ચ વિશ્લેષણ"],
"Savings":["बचत","बचत","બચત"],
"Privacy Center":["गोपनीयता केंद्र","गोपनीयता केंद्र","ગોપનીયતા કેન્દ્ર"],
"Help":["मदद","मदत","મદદ"],
"Settings":["सेटिंग्स","सेटिंग्ज","સેટિંગ્સ"],
"Clear All Data":["सारा डेटा हटाएँ","सर्व डेटा काढा","બધો ડેટા કાઢો"],
"Find the leaks. Keep your money.":["लीक पकड़ें। पैसा बचाएँ।","गळती शोधा. पैसे वाचवा.","લીક શોધો. પૈસા બચાવો."],
"Find the money you're losing without noticing.":["वह पैसा खोजें जो चुपचाप कट रहा है।","नकळत जाणारे पैसे शोधा.","જાણ બહાર જતા પૈસા શોધો."],
"Upload your bank statement and discover hidden subscriptions, recurring expenses and potential savings.":["अपना बैंक स्टेटमेंट डालें और छिपे सब्सक्रिप्शन, बार-बार होने वाले खर्च और संभावित बचत देखें।","तुमचे बँक स्टेटमेंट टाका आणि लपलेली सबस्क्रिप्शन, वारंवार होणारे खर्च आणि संभाव्य बचत पाहा.","તમારું બેંક સ્ટેટમેન્ટ નાખો અને છુપાયેલા સબ્સ્ક્રિપ્શન, વારંવાર થતા ખર્ચ અને શક્ય બચત જુઓ."],
"Drop your statement here":["अपना स्टेटमेंट यहाँ छोड़ें","तुमचे स्टेटमेंट येथे टाका","તમારું સ્ટેટમેન્ટ અહીં મૂકો"],
"Browse files":["फ़ाइल चुनें","फाइल निवडा","ફાઇલ પસંદ કરો"],
"PDF, XLSX or CSV. It needs Date, Description and Debit (or Amount) columns.":["PDF, XLSX या CSV। उसमें Date, Description और Debit (या Amount) कॉलम हों।","PDF, XLSX किंवा CSV. त्यात Date, Description आणि Debit (किंवा Amount) कॉलम हवेत.","PDF, XLSX અથવા CSV. તેમાં Date, Description અને Debit (અથવા Amount) કૉલમ જોઈએ."],
"Before you choose a file":["फ़ाइल चुनने से पहले","फाइल निवडण्यापूर्वी","ફાઇલ પસંદ કરતા પહેલાં"],
"Your file is analysed by this browser, on your device. It is not uploaded.":["आपकी फ़ाइल आपके डिवाइस पर इसी ब्राउज़र में पढ़ी जाती है। वह अपलोड नहीं होती।","तुमची फाइल तुमच्याच डिव्हाइसवर या ब्राउझरमध्ये वाचली जाते. ती अपलोड होत नाही.","તમારી ફાઇલ તમારા જ ડિવાઇસ પર આ બ્રાઉઝરમાં વંચાય છે. તે અપલોડ થતી નથી."],
"No statement data is saved. Closing or refreshing the tab erases it.":["स्टेटमेंट का कोई डेटा सेव नहीं होता। टैब बंद या रीफ़्रेश करने पर मिट जाता है।","स्टेटमेंटचा कोणताही डेटा साठवला जात नाही. टॅब बंद किंवा रिफ्रेश केल्यास तो पुसला जातो.","સ્ટેટમેન્ટનો કોઈ ડેટા સેવ થતો નથી. ટૅબ બંધ કે રિફ્રેશ કરતાં તે ભૂંસાઈ જાય છે."],
"LeakLens never asks for bank passwords, PINs, OTPs or card details.":["LeakLens कभी बैंक पासवर्ड, PIN, OTP या कार्ड की जानकारी नहीं माँगता।","LeakLens कधीही बँक पासवर्ड, PIN, OTP किंवा कार्ड माहिती मागत नाही.","LeakLens ક્યારેય બેંક પાસવર્ડ, PIN, OTP કે કાર્ડની વિગત માંગતું નથી."],
"Explore the demo":["डेमो देखें","डेमो पाहा","ડેમો જુઓ"],
"No statement yet":["अभी कोई स्टेटमेंट नहीं","अजून स्टेटमेंट नाही","હજી કોઈ સ્ટેટમેન્ટ નથી"],
"Add a statement":["स्टेटमेंट जोड़ें","स्टेटमेंट जोडा","સ્ટેટમેન્ટ ઉમેરો"],
"Demo mode. Every transaction and result you see is fictional.":["डेमो मोड। दिख रहे सभी लेन-देन और नतीजे काल्पनिक हैं।","डेमो मोड. दिसणारे सर्व व्यवहार आणि निकाल काल्पनिक आहेत.","ડેમો મોડ. દેખાતા બધા વ્યવહાર અને પરિણામ કાલ્પનિક છે."],
"Check another statement":["दूसरा स्टेटमेंट जाँचें","दुसरे स्टेटमेंट तपासा","બીજું સ્ટેટમેન્ટ તપાસો"],
"Total monthly spending":["कुल मासिक खर्च","एकूण मासिक खर्च","કુલ માસિક ખર્ચ"],
"Active recurring payments":["चालू नियमित भुगतान","सुरू असलेली नियमित देयके","ચાલુ નિયમિત ચુકવણી"],
"Potential monthly savings":["संभावित मासिक बचत","संभाव्य मासिक बचत","શક્ય માસિક બચત"],
"Detected subscriptions":["मिले हुए सब्सक्रिप्शन","सापडलेली सबस्क्रिप्शन","મળેલા સબ્સ્ક્રિપ્શન"],
"Monthly spending":["महीने का खर्च","महिन्याचा खर्च","માસિક ખર્ચ"],
"Subscription breakdown":["सब्सक्रिप्शन का ब्योरा","सबस्क्रिप्शनचा तपशील","સબ્સ્ક્રિપ્શનની વિગત"],
"Recurring payment timeline":["आने वाले नियमित भुगतान","येणारी नियमित देयके","આવનારી નિયમિત ચુકવણી"],
"Spending by category":["श्रेणी के अनुसार खर्च","प्रकारानुसार खर्च","પ્રકાર મુજબ ખર્ચ"],
"Recent detected transactions":["हाल के लेन-देन","अलीकडील व्यवहार","તાજેતરના વ્યવહાર"],
"Ask about your money":["अपने पैसे के बारे में पूछें","तुमच्या पैशांबद्दल विचारा","તમારા પૈસા વિશે પૂછો"],
"Ask":["पूछें","विचारा","પૂછો"],
"By category":["श्रेणी के अनुसार","प्रकारानुसार","પ્રકાર મુજબ"],
"Unusual payments":["असामान्य भुगतान","असामान्य देयके","અસામાન્ય ચુકવણી"],
"Bank charges":["बैंक शुल्क","बँक शुल्क","બેંક ચાર્જ"],
"Possible double payments":["शायद दो बार हुए भुगतान","कदाचित दोनदा झालेली देयके","કદાચ બે વાર થયેલી ચુકવણી"],
"Charge details":["कटौती का पूरा ब्योरा","कपातीचा पूर्ण तपशील","કપાતની પૂરી વિગત"],
"Small cuts up to ₹50":["₹50 तक की छोटी कटौती","₹50 पर्यंतच्या छोट्या कपाती","₹50 સુધીની નાની કપાત"],
"All payments":["सभी भुगतान","सर्व देयके","બધી ચુકવણી"],
"Enquiry":["पूछताछ","चौकशी","પૂછપરછ"],
"Copy message":["संदेश कॉपी करें","संदेश कॉपी करा","સંદેશ કૉપિ કરો"],
"Fix a category":["श्रेणी सुधारें","प्रकार दुरुस्त करा","પ્રકાર સુધારો"],
"Calculator":["कैलकुलेटर","कॅल्क्युलेटर","કેલ્ક્યુલેટર"],
"Estimated yearly savings":["अनुमानित सालाना बचत","अंदाजे वार्षिक बचत","અંદાજિત વાર્ષિક બચત"],
"Estimated monthly savings":["अनुमानित मासिक बचत","अंदाजे मासिक बचत","અંદાજિત માસિક બચત"],
"Selected":["चुने हुए","निवडलेले","પસંદ કરેલા"],
"Total recurring monthly expenses":["कुल नियमित मासिक खर्च","एकूण नियमित मासिक खर्च","કુલ નિયમિત માસિક ખર્ચ"],
"Ticking a box cancels nothing. LeakLens cannot cancel payments or subscriptions. Stopping a payment, such as a UPI AutoPay, may not end the subscription, and you could still owe the company. Cancel with the company too.":["टिक करने से कुछ रद्द नहीं होता। LeakLens भुगतान या सब्सक्रिप्शन रद्द नहीं कर सकता। UPI AutoPay रोकने से सब्सक्रिप्शन बंद न भी हो, और कंपनी का पैसा बाकी रह सकता है। कंपनी के पास भी रद्द करें।","टिक केल्याने काहीही रद्द होत नाही. LeakLens देयक किंवा सबस्क्रिप्शन रद्द करू शकत नाही. UPI AutoPay थांबवले तरी सबस्क्रिप्शन सुरू राहू शकते आणि कंपनीचे पैसे बाकी राहू शकतात. कंपनीकडेही रद्द करा.","ટિક કરવાથી કશું રદ થતું નથી. LeakLens ચુકવણી કે સબ્સ્ક્રિપ્શન રદ કરી શકતું નથી. UPI AutoPay રોકવાથી સબ્સ્ક્રિપ્શન બંધ ન પણ થાય અને કંપનીના પૈસા બાકી રહી શકે. કંપની પાસે પણ રદ કરો."],
"Download report":["रिपोर्ट डाउनलोड करें","अहवाल डाउनलोड करा","રિપોર્ટ ડાઉનલોડ કરો"],
"Print or save as PDF":["प्रिंट करें या PDF सेव करें","प्रिंट करा किंवा PDF सेव्ह करा","પ્રિન્ટ કરો અથવા PDF સેવ કરો"],
"Add reminders to calendar":["कैलेंडर में रिमाइंडर जोड़ें","कॅलेंडरमध्ये स्मरणपत्रे जोडा","કૅલેન્ડરમાં રિમાઇન્ડર ઉમેરો"],
"Active recurring payment":["चालू नियमित भुगतान","सुरू नियमित देयक","ચાલુ નિયમિત ચુકવણી"],
"Possibly forgotten subscription":["शायद भूला हुआ सब्सक्रिप्शन","कदाचित विसरलेले सबस्क्रिप्शन","કદાચ ભુલાયેલું સબ્સ્ક્રિપ્શન"],
"Essential recurring payment":["ज़रूरी नियमित भुगतान","आवश्यक नियमित देयक","જરૂરી નિયમિત ચુકવણી"],
"Uncertain recurring payment":["अनिश्चित नियमित भुगतान","अनिश्चित नियमित देयक","અનિશ્ચિત નિયમિત ચુકવણી"],
"All":["सभी","सर्व","બધા"],
"How to get your statement":["स्टेटमेंट कैसे निकालें","स्टेटमेंट कसे मिळवावे","સ્ટેટમેન્ટ કેવી રીતે મેળવવું"],
"Open your bank's official app or net banking.":["अपने बैंक का आधिकारिक ऐप या नेट बैंकिंग खोलें।","तुमच्या बँकेचे अधिकृत ॲप किंवा नेट बँकिंग उघडा.","તમારી બેંકની સત્તાવાર ઍપ અથવા નેટ બેંકિંગ ખોલો."],
"Look for Statement or Account Statement.":["Statement या Account Statement ढूँढें।","Statement किंवा Account Statement शोधा.","Statement અથવા Account Statement શોધો."],
"Choose the last 6 months, so repeating payments can be found.":["पिछले 6 महीने चुनें, ताकि बार-बार होने वाले भुगतान मिल सकें।","मागील 6 महिने निवडा, म्हणजे वारंवार होणारी देयके सापडतील.","છેલ્લા 6 મહિના પસંદ કરો, જેથી વારંવાર થતી ચુકવણી મળે."],
"Download as Excel or CSV if you can. PDF also works for many layouts.":["हो सके तो Excel या CSV डाउनलोड करें। कई तरह के PDF भी चलते हैं।","शक्य असल्यास Excel किंवा CSV डाउनलोड करा. अनेक प्रकारचे PDF देखील चालतात.","શક્ય હોય તો Excel અથવા CSV ડાઉનલોડ કરો. ઘણા પ્રકારની PDF પણ ચાલે છે."],
"If your file is not accepted":["अगर फ़ाइल न खुले","फाइल न स्वीकारल्यास","ફાઇલ ન સ્વીકારાય તો"],
"The columns must include Date, Description (or Narration) and Debit, Withdrawal or Amount.":["कॉलम में Date, Description (या Narration) और Debit, Withdrawal या Amount होना चाहिए।","कॉलममध्ये Date, Description (किंवा Narration) आणि Debit, Withdrawal किंवा Amount असावे.","કૉલમમાં Date, Description (અથવા Narration) અને Debit, Withdrawal અથવા Amount હોવું જોઈએ."],
"A scanned or photographed PDF has no text, so it cannot be read.":["स्कैन या फ़ोटो वाली PDF में टेक्स्ट नहीं होता, इसलिए वह पढ़ी नहीं जा सकती।","स्कॅन किंवा फोटो असलेल्या PDF मध्ये मजकूर नसतो, म्हणून ती वाचता येत नाही.","સ્કેન કે ફોટાવાળી PDF માં લખાણ હોતું નથી, તેથી તે વાંચી શકાતી નથી."],
"Password protected Excel files cannot be opened. Save a copy without a password.":["पासवर्ड वाली Excel फ़ाइल नहीं खुलती। बिना पासवर्ड की कॉपी सेव करें।","पासवर्ड असलेली Excel फाइल उघडत नाही. पासवर्डशिवाय प्रत सेव्ह करा.","પાસવર્ડવાળી Excel ફાઇલ ખૂલતી નથી. પાસવર્ડ વગરની નકલ સેવ કરો."],
"Old .xls files are not supported. Save them as .xlsx.":["पुरानी .xls फ़ाइल नहीं चलती। उसे .xlsx में सेव करें।","जुनी .xls फाइल चालत नाही. ती .xlsx म्हणून सेव्ह करा.","જૂની .xls ફાઇલ ચાલતી નથી. તેને .xlsx તરીકે સેવ કરો."],
"After a PDF, compare a few entries and the total with your statement.":["PDF के बाद कुछ एंट्री और कुल रकम अपने स्टेटमेंट से मिला लें।","PDF नंतर काही नोंदी आणि एकूण रक्कम स्टेटमेंटशी पडताळा.","PDF પછી થોડી એન્ટ્રી અને કુલ રકમ સ્ટેટમેન્ટ સાથે સરખાવો."],
"This PDF is locked":["यह PDF लॉक है","ही PDF लॉक आहे","આ PDF લૉક છે"],
"Enter the password of the PDF file. It is not your net banking password, OTP or PIN. It is used on this device only.":["PDF फ़ाइल का पासवर्ड डालें। यह नेट बैंकिंग पासवर्ड, OTP या PIN नहीं है। यह सिर्फ़ इसी डिवाइस पर इस्तेमाल होता है।","PDF फाइलचा पासवर्ड टाका. हा नेट बँकिंग पासवर्ड, OTP किंवा PIN नाही. तो फक्त याच डिव्हाइसवर वापरला जातो.","PDF ફાઇલનો પાસવર્ડ નાખો. આ નેટ બેંકિંગ પાસવર્ડ, OTP કે PIN નથી. તે ફક્ત આ ડિવાઇસ પર વપરાય છે."],
"Open":["खोलें","उघडा","ખોલો"],
"Cancel":["रद्द करें","रद्द करा","રદ કરો"]};
  const CODES = ["en", "hi", "mr", "gu"], KEY = "leaklens-language";
  let language = "en";
  try { const saved = localStorage.getItem(KEY); if (CODES.includes(saved)) language = saved; } catch { /* English */ }

  const translate = (english) => {
    const index = CODES.indexOf(language) - 1;
    if (index < 0) return english;
    const counted = /^(.*) \((\d+)\)$/.exec(english); // for example "All (9)"
    if (counted && WORDS[counted[1]]) return `${WORDS[counted[1]][index]} (${counted[2]})`;
    return Object.hasOwn(WORDS, english) ? WORDS[english][index] : english;
  };

  function translateNode(node) {
    // Statement text, messages to copy and the example questions must stay as written.
    if (node.parentElement?.closest("pre, script, #examples, .info, [data-keep]")) return;
    const now = node.data.trim();
    if (!now) return;
    if (node.shown !== now) node.english = now; // the app wrote new text
    const next = translate(node.english);
    node.shown = next;
    if (next !== now) node.data = node.data.replace(now, () => next);
  }
  function walk(root) {
    if (root.nodeType === Node.TEXT_NODE) return translateNode(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) translateNode(walker.currentNode);
  }

  const pick = document.getElementById("language");
  pick.value = language;
  pick.onchange = () => {
    language = pick.value;
    try { localStorage.setItem(KEY, language); } catch { /* lasts for this visit only */ }
    document.documentElement.lang = language;
    walk(document.body);
  };
  document.documentElement.lang = language;
  walk(document.body);
  new MutationObserver((changes) => changes.forEach((c) => (c.type === "characterData" ? translateNode(c.target) : c.addedNodes.forEach(walk))))
    .observe(document.body, { childList: true, subtree: true, characterData: true });
})();

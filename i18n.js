/* Loka i18n — flat keys, two languages, no build step.
   Rules:
   - Never store translated text in a variable or in the DOM. Store the key; call t() at render time.
   - Static markup carries data-i18n / data-i18n-ph / data-i18n-aria / data-i18n-title keys only.
   - Brand names and usernames are marked translate="no" so the runtime scanner ignores them. */
(function () {
  "use strict";

  var MSG = {
    ar: {
      "lang.switch": "English",
      "lang.current": "عربي",

      "page.home.title": "LOKA — سوق إلكتروني",
      "page.home.desc": "LOKA — سوق إلكتروني: تصفح المنتجات والخدمات وادفع بعملة Pi.",
      "page.product.title": "منتج — LOKA",
      "page.sell.title": "بيع منتج — LOKA",
      "page.stats.title": "أرقام Loka",
      "page.orders.title": "طلباتي — LOKA",
      "page.notfound.title": "الصفحة غير موجودة — LOKA",

      "nav.signIn": "تسجيل الدخول بـ Pi",
      "nav.signingIn": "جارٍ تسجيل الدخول...",
      "nav.orders": "طلباتي (للبايع)",
      "nav.home": "الرئيسية",
      "footer.tagline": "LOKA — سوق إلكتروني",
      "footer.privacy": "بنسجّل اسم مستخدم Pi والـUID والزيارات والطلبات والتقييمات. التفاصيل في صفحة الشروط والخصوصية.",
      "footer.rights": "© 2026 LOKA",
      "testnet.badge": "بيئة تجريبية — Testnet",

      "home.welcome": "مرحباً بك في",
      "home.sub": "سوقك الإلكتروني لاكتشاف المنتجات والخدمات والفرص.",
      "home.explore": "اكتشف السوق",
      "home.sell": "بيع أي حاجة",
      "home.cats": "تصفح الأقسام",
      "home.products": "المنتجات المتاحة",
      "home.luck.title": "رسالة أمل",
      "home.luck.banner": "رسالة أمل مستنياك — {price} Pi",
      "home.appRating.bar": "تقييم التطبيق",
      "home.appRating.none": "مفيش تقييمات لسه",
      "home.appRating.one": "تقييم واحد",
      "home.appRating.count": "{n} تقييم",
      "home.appRating.rate": "قيّم التطبيق",
      "home.appRating.edit": "عدّل تقييمك",
      "home.appRating.title": "قيّم التطبيق",
      "home.appRating.note": "تقييمك بيظهر على طول. التعليقات المسيئة بتتشال بعد المراجعة.",
      "home.appRating.ph": "تعليقك (اختياري)",
      "home.appRating.send": "أرسل التقييم",
      "home.appRating.sending": "جارٍ الإرسال...",
      "home.appRating.cancel": "إلغاء",
      "home.appRating.stars": "اختار من ١ لـ٥ نجوم.",

      "tag.all": "الكل",
      "tag.digital": "منتجات رقمية",
      "tag.services": "خدمات",
      "tag.design": "تصميم",
      "tag.other": "أخرى",
      "tag.luck": "أمل",

      "search.ph": "ابحث عن منتج...",
      "products.loading": "جارٍ تحميل المنتجات...",
      "products.empty": "مفيش منتجات في القسم ده.",
      "products.noSearch": "مفيش منتجات مطابقة لبحثك.",

      "product.loading": "جارٍ تحميل المنتج...",
      "product.notFound": "المنتج غير موجود.",
      "product.backToMarket": "ارجع للسوق",
      "product.loadError": "تعذر تحميل المنتج. جرّب تاني.",
      "product.add": "أضف للسلة",
      "product.buy": "اشترِ الآن",
      "product.buyOnly": "اشتري المنتج",
      "product.seller": "البايع:",
      "product.priceNote": "السعر بالـPi.",
      "product.noRatings": "مفيش تقييمات لسه",
      "product.ratingLine": "{avg} / 5 · {n}",
      "product.reviewsTitle": "تقييمات المشترين ({n})",
      "product.reviewsEmpty": "مفيش تقييمات لسه. أول تقييم يبقى من مشتري.",
      "product.reviewUser": "مستخدم",
      "product.reviewTitle": "قيّم المنتج",
      "product.reviewPh": "تجربتك مع المنتج (اختياري)",
      "product.reviewSend": "أرسل التقييم",
      "product.reviewSending": "جارٍ الإرسال...",
      "product.reviewBuyersOnly": "التقييم للمشترين بس. اشتري المنتج الأول وبعد كده تقدر تقيّمه.",
      "product.reviewSignIn": "سجّل الدخول بـ Pi عشان تقيّم المنتج.",
      "product.added": "اتضاف للسلة.",
      "product.goCart": "روح للسلة وكمّل الدفع",
      "product.signInToPay": "لزم تسجل دخول بـ Pi عشان تكمّل الدفع",
      "product.luckOnce": "رسالتك بتوصل مرة واحدة — دي رسالتك.",
      "product.seeLuck": "شوف رسالتك —",
      "product.rateIt": "قيّم المنتج",
      "product.onlyBuyers": "التقييم للمشترين بس.",

      "reviews.one": "{n} تقييم",
      "reviews.many": "{n} تقييم",

      "cart.title": "سلة المشتريات",
      "purchases.paid": "مدفوع",
      "purchases.delivered": "اتسلّم",
      "purchases.confirm": "استلمت — أكّد الاستلام",
      "purchases.confirmed": "تمام، اتسجل إنك استلمت.",
      "purchases.confirmFailed": "مقدرناش نسجّل الاستلام، جرّب تاني.",
      "nav.purchases": "مشترياتي",
      "nav.legal": "الشروط والخصوصية",
      "page.purchases.title": "مشترياتي — LOKA",
      "page.legal.title": "الشروط والخصوصية — LOKA",
      "sell.closed": "الصفحة دي للمالك بس دلوقتي: المتجر بيبيع منتجات Loka نفسها في المرحلة الحالية.",
      "sell.signInPrompt": "سجّل الدخول بـ Pi عشان تقدر تعرض منتجك. لو بتفتح الصفحة من متصفح عادي، افتح اللينك من جوه Pi Browser.",
      "purchases.title": "مشترياتي",
      "purchases.subtitle": "كل طلباتك محفوظة في الداتابيز — تقدر تفتح التسليم تاني في أي وقت.",
      "purchases.signIn": "سجّل الدخول بـ Pi عشان تشوف مشترياتك.",
      "purchases.needBrowser": "افتح اللينك من جوه Pi Browser.",
      "purchases.loading": "جارٍ تحميل المشتريات...",
      "purchases.none": "مفيش مشتريات لسه.",
      "purchases.failed": "مش قادر أجيب المشتريات دلوقتي.",
      "purchases.amount": "المبلغ",
      "purchases.date": "التاريخ",
      "purchases.status": "الحالة",
      "purchases.show": "اعرض التسليم",
      "purchases.hide": "اقفل التسليم",
      "purchases.noDelivery": "المنتج ده ملهوش تسليم محفوظ.",
      "purchases.paid": "مدفوع",
      "purchases.pending": "معلّق",
      "legal.title": "الشروط والخصوصية",
      "legal.updated": "آخر تحديث: ٢٩ ديسمبر ٢٠٢٦",
      "legal.terms.h": "شروط الاستخدام",
      "legal.terms.p": "Loka متجر بيبيع منتجات رقمية بـ Pi، وبيشغّله فريق Loka. دلوقتي كل المنتجات المعروضة منتجات Loka نفسها.\nالطلب بيتسجل على حساب Pi بتاعك بعد ما الدفع يكتمل، والتسليم بيظهر في صفحة مشترياتك وفي نفس الصفحة بعد الشراء.\nممنوع إعادة بيع المحتوى أو نشره. الأسعار بالـPi وبتتغير من غير إشعار.\nبنقدر نوقف أي حساب يسيء استخدام المتجر.",
      "legal.privacy.h": "الخصوصية",
      "legal.privacy.p": "بنخزّن: اسم مستخدم Pi والـUID، وقت كل دخول، زيارات الصفحات (بمعرّف عشوائي في المتصفح)، الطلبات (رقم الدفع، المنتج، المبلغ، الحالة، التاريخ)، والتقييمات اللي بتكتبها.\nمش بنخزّن إيميل ولا رقم تليفون ولا بيانات كارت.\nالبيانات محفوظة على Supabase، وبنستخدمها لتشغيل المتجر وعرض مشترياتك وإحصاءات مجمّعة.\nتقدر تطلب مسح بياناتك من خلال التواصل تحت.",
      "legal.refund.h": "الاسترجاع",
      "legal.refund.p": "المنتجات رقمية وبتتسلّم فورًا. لو التسليم مش وصل أو مش شغّال، كلّمنا في خلال ٧ أيام من الدفع ومعاك رقم الدفع، وبنرجّع المبلغ بالـPi.\nرسالة الأمل بتتسلّم مرة واحدة وبتظهر على طول، فمش بترجع بعد ما تظهر.",
      "legal.security.h": "الأمان",
      "legal.security.p": "لو لقيت مشكلة أمنية في المتجر، اكتب على lokaromany87@gmail.com وحط كلمة SECURITY في أول العنوان، وقوللنا إيه المشكلة وخطوات تكرارها. بنرد في خلال ٧٢ ساعة. من فضلك ماتجربش على حساب حد تاني وماتنشرش المشكلة قبل ما نصلحها.",
      "legal.contact.h": "التواصل",
      "legal.contact.p": "لأي سؤال أو مشكلة في طلب، اكتب على lokaromany87@gmail.com واذكر رقم الدفع.",
      "cart.empty": "السلة فارغة",
      "cart.total": "الإجمالي:",
      "cart.note": "الأسعار بالـPi.",
      "cart.pay": "الدفع باستخدام Pi",
      "cart.remove": "حذف",
      "cart.line": "{name} × {qty} — {amount} Pi",
      "cart.added": "تمت إضافة المنتج إلى السلة.",

      "order.title": "تم الدفع بنجاح",
      "order.products": "المنتجات:",
      "order.amount": "المبلغ:",
      "order.txid": "رقم العملية:",
      "order.paymentId": "رقم الدفع:",
      "order.done": "تم",
      "order.yourItem": "منتجك",
      "order.keep": "احفظ الرسالة دي أو انسخها دلوقتي.",

      "pay.preparing": "جارٍ تجهيز الدفع...",
      "pay.approving": "جارٍ اعتماد عملية الدفع...",
      "pay.approved": "تم اعتماد الدفع. أكّد العملية في محفظة Pi.",
      "pay.approveFailed": "فشل اعتماد الدفع من السيرفر: {msg}. لا تبدأ عملية دفع أخرى قبل مراجعة العملية الحالية.",
      "pay.notApproved": "لم ينجح اعتماد العملية. لا يمكن تأكيدها من التطبيق.",
      "pay.confirming": "جارٍ تأكيد العملية...",
      "pay.notConfirmed": "السيرفر لم يؤكد اكتمال الدفع.",
      "pay.grantFailed": "الدفع تم بس الطلب ما اتسجلش. ابعتلنا رقم العملية ده: {id}",
      "pay.confirmed": "تم تأكيد الدفع بنجاح.",
      "pay.confirmFailed": "تعذر تأكيد الدفع على السيرفر: {msg}. احتفظ ببيانات العملية ولا تكرر الدفع.",
      "pay.cancelled": "تم إلغاء عملية الدفع.",
      "pay.error": "حدث خطأ في الدفع: {msg}",
      "pay.startError": "تعذر بدء الدفع: {msg}",
      "pay.needApproval": "لازم توافق على إذن الدفع من Pi مرة واحدة الأول.",
      "pay.invalidAmount": "قيمة الدفع غير صحيحة.",
      "pay.sdkNotReady": "Pi SDK غير جاهز. افتح التطبيق داخل Pi Browser.",
      "pay.signInFirst": "سجّل الدخول باستخدام Pi أولاً.",
      "pay.cartEmpty": "السلة فارغة.",
      "pay.preparingWallet": "جارٍ تجهيز الدفع...",

      "auth.openApp": "افتح LOKA داخل Pi Browser لاستخدام خدمات Pi.",
      "auth.openLink": "افتح اللينك من جوه Pi Browser",
      "auth.incomplete": "بيانات تسجيل الدخول غير مكتملة.",
      "auth.signedIn": "تم تسجيل الدخول بحساب Pi بنجاح.",
      "auth.failed": "فشل تسجيل الدخول: {msg}",
      "auth.needSell": "سجّل الدخول بـ Pi الأول عشان تعرض حاجتك للبيع.",
      "auth.needRate": "سجّل الدخول بـ Pi الأول عشان تقيّم التطبيق.",
      "auth.need": "سجّل الدخول بـ Pi الأول.",
      "auth.incompletePayment": "يوجد دفع سابق غير مكتمل، هيتم مراجعته بعد تسجيل الدخول.",
      "auth.incompleteChecked": "تمت مراجعة الدفع السابق.",
      "auth.incompleteNeedsReview": "الدفع السابق محتاج مراجعة.",
      "auth.incompleteFailed": "تعذرت مراجعة الدفع السابق: {msg}",
      "auth.signInAgain": "سجّل الدخول من جديد.",

      "sell.title": "بيع منتج",
      "sell.hint": "اعرض منتجك أو خدمتك. المنتج بيظهر في المتجر على طول، وبيتراجع يوميًا.",
      "sell.name": "اسم المنتج",
      "sell.description": "الوصف",
      "sell.details": "تفاصيل (اختياري)",
      "sell.delivery": "التسليم (اختياري)",
      "sell.price": "السعر بالـPi",
      "sell.category": "القسم",
      "sell.image": "صورة المنتج (مطلوبة)",
      "sell.publish": "انشر المنتج",
      "sell.publishing": "جارٍ نشر المنتج...",
      "sell.published": "تم نشر المنتج. هيظهر في المتجر.",
      "sell.phName": "مثال: تصميم شعار",
      "sell.phDescription": "اكتب اللي المشتري بياخده بالظبط، وليه يشتريه منك",
      "sell.phDetails": "مثال: المقاس، الصيغة، مدة التسليم",
      "sell.phDelivery": "لينك أو كود أو محتوى — المشتري بيشوفه بعد الدفع بس",
      "sell.signedIn": "تم تسجيل الدخول. اكتب بيانات المنتج وانشره.",
      "sell.needBrowser": "افتح الصفحة من جوه Pi Browser عشان تسجل الدخول.",
      "sell.imagePreview": "معاينة الصورة",
      "sell.imageReadError": "تعذر قراءة الصورة.",
      "sell.imageBad": "الصورة مش مقروءة.",

      "stats.title": "أرقام Loka",
      "stats.private": "صفحة خاصة.",
      "stats.checking": "جارٍ التحقق...",
      "stats.visitorsToday": "زوار النهارده",
      "stats.totalVisitors": "إجمالي الزوار",
      "stats.piUsers": "مستخدمين سجلوا بـ Pi",
      "stats.piUsersList": "اللي سجلوا دخول بـ Pi",
      "stats.lastUpdated": "آخر تحديث: {when}",
      "stats.none": "مفيش حد سجل دخول لسه.",
      "stats.denied": "الصفحة دي خاصة.",
      "stats.deniedSub": "افتحها من Pi Browser بحساب مسموح، أو باللينك اللي جواه المفتاح.",
      "stats.notFound": "الصفحة غير موجودة",
      "stats.notFoundSub": "مفيش حاجة هنا.",

      "orders.title": "طلباتي",
      "orders.subtitle": "الطلبات اللي اتباعت من منتجاتك، ونصيبك من كل بيعة بعد عمولة المنصة ١٠٪.",
      "orders.signIn": "سجّل الدخول بـ Pi عشان تشوف طلباتك.",
      "orders.signingIn": "جارٍ تسجيل الدخول...",
      "orders.needBrowser": "افتح الصفحة من جوه Pi Browser عشان تسجل الدخول.",
      "orders.loading": "جارٍ تحميل الطلبات...",
      "orders.none": "مفيش طلبات على منتجاتك لسه.",
      "orders.failed": "تعذر تحميل الطلبات. جرّب تاني.",
      "orders.count": "عدد الطلبات",
      "orders.gross": "إجمالي المبيعات",
      "orders.fee": "عمولة المنصة",
      "orders.net": "نصيبك",
      "orders.buyer": "المشتري",
      "orders.qty": "الكمية",
      "orders.amount": "المبلغ",
      "orders.paid": "مدفوع",
      "orders.product": "المنتج",
      "orders.date": "التاريخ",

      "status.active": "متاح",
      "status.hidden": "مخفي",
      "status.sold_out": "مباع",

      "toast.close": "إغلاق",
      "dialog.ok": "موافق",
      "dialog.cancel": "إلغاء",

      "error.generic": "حصل خطأ، جرّب تاني.",
      "error.network": "الشبكة مش متاحة. جرّب تاني.",
      "error.unauthorized": "سجّل الدخول من جديد.",
      "error.forbidden": "مش مسموح بالعملية دي.",
      "error.not_found": "الحاجة دي مش موجودة.",
      "error.invalid_id": "الطلب غير صحيح.",
      "error.invalid_product": "المنتج غير صحيح.",
      "error.invalid_name": "اسم المنتج لازم يكون بين ٣ و٨٠ حرف.",
      "error.invalid_description": "الوصف لازم يكون بين ٢٠ و٨٠٠ حرف.",
      "error.invalid_details": "التفاصيل طويلة، خليها أقل من ٢٠٠ حرف.",
      "error.invalid_category": "اختار قسم صحيح.",
      "error.delivery_required": "المنتج الرقمي لازم يكون فيه حاجة تتسلّم للشاري (لينك أو كود أو المحتوى).",
      "error.invalid_price": "السعر لازم يكون بين 0.01 و1000 Pi.",
      "error.invalid_image": "صيغة الصورة مش مدعومة. استخدم PNG أو JPG أو WebP.",
      "error.invalid_comment": "التعليق مش مقبول، عدّله وجرّب تاني.",
      "error.invalid_stars": "اختار من ١ لـ٥ نجوم.",
      "error.image_required": "لازم ترفع صورة للمنتج.",
      "error.image_too_large": "الصورة كبيرة. جرّب صورة أصغر.",
      "error.image_upload_failed": "تعذر رفع الصورة، جرّب تاني.",
      "error.blocked_content": "المحتوى ده مش مسموح في المتجر.",
      "error.duplicate_product": "عندك منتج بنفس الاسم بالفعل.",
      "error.not_buyer": "التقييم للمشترين بس.",
      "error.already_bought": "انت اشتريت المنتج ده قبل كده.",
      "error.store_not_configured": "المتجر مش متظبط على السيرفر.",
      "error.store_unavailable": "المتجر مش متاح دلوقتي. جرّب تاني.",
      "error.orders_unavailable": "الطلبات مش متاحة دلوقتي. جرّب تاني.",
      "error.stats_failed": "تعذر تحميل الأرقام. جرّب تاني.",
      "error.insert_failed": "تعذر حفظ البيانات. جرّب تاني.",
      "error.update_failed": "تعذر تحديث البيانات. جرّب تاني.",
      "error.unknown_op": "طلب غير معروف.",
      "error.method_not_allowed": "طلب غير مسموح.",
      "error.missing_payment_id": "رقم العملية ناقص.",
      "error.missing_txid": "بيانات تأكيد الدفع ناقصة.",
      "error.server_misconfigured": "الخدمة مش متظبطة على السيرفر.",
      "error.pi_api_error": "تعذر الاتصال بخدمة Pi. جرّب تاني.",
      "error.amount_mismatch": "المبلغ مش مطابق للطلب.",
      "error.unknown_products": "في منتج في الطلب مش موجود.",
      "error.payment_not_found": "العملية مش موجودة.",
      "nav.ads": "إعلانات",
      "page.ads.title": "بيع أي حاجة — LOKA",
      "ads.title": "بيع أي حاجة",
      "ads.safety": "إعلانات مبوبة بين الناس. الدفع عند الاستلام بس: ادفع بعد ما تشوف الحاجة، ومتبعتش عربون لحد.",
      "ads.name": "اسم المنتج",
      "ads.phName": "مثال: موبايل سامسونج A15",
      "ads.desc": "الوصف",
      "ads.phDesc": "اكتب الحالة والمقاس وكل حاجة المشتري محتاج يعرفها",
      "ads.country": "البلد",
      "ads.city": "المدينة",
      "ads.phCity": "اكتب المدينة (فيه اقتراحات لما تختار البلد)",
      "ads.other": "أخرى",
      "ads.phOther": "اكتب اسمها",
      "ads.price": "السعر بالـ π — الدفع عند الاستلام",
      "ads.seller": "اسم البائع",
      "ads.phSeller": "اسمك في Pi بيتكتب لوحده",
      "ads.contactType": "طريقة التواصل",
      "ads.whatsapp": "واتساب",
      "ads.phone": "اتصال",
      "ads.number": "رقم الموبايل بمفتاح الدولة",
      "ads.phNumber": "مثال: +201012345678",
      "ads.photos": "صور المنتج (من صورة لـ٤)",
      "ads.pickPhotos": "اختار صور",
      "ads.removePhoto": "شيل الصورة",
      "ads.photosChosen.one": "صورة واحدة مختارة",
      "ads.photosChosen.many": "{n} صور مختارة",
      "ads.unit": "باي",
      "ads.photoPreview": "معاينة الصورة",
      "ads.post": "انشر الإعلان",
      "ads.posting": "جارٍ النشر...",
      "ads.posted": "تم نشر الإعلان.",
      "ads.signedIn": "تم تسجيل الدخول. اكتب بيانات الإعلان وانشره.",
      "ads.signingIn": "جارٍ تسجيل الدخول...",
      "ads.err.nosdk": "افتح الصفحة من جوه Pi Browser عشان تسجل الدخول.",
      "ads.err.slow": "الدخول واخد وقت أطول من المعتاد. اقفل الصفحة وافتحها من Pi Browser تاني.",
      "ads.feedTitle": "الإعلانات",
      "ads.expiry": "الإعلان بيقف بعد ٣٠ يوم. لما تبيع، اضغط «تم البيع» عشان يتشال من القايمة.",
      "ads.loading": "جارٍ تحميل الإعلانات...",
      "ads.empty": "مفيش إعلانات لسه. كن أول واحد.",
      "ads.more": "عرض المزيد",
      "ads.by": "البائع:",
      "ads.sold": "تم البيع",
      "ads.soldDone": "تم قفل الإعلان.",
      "ads.confirmSold": "الإعلان هيتشال من القايمة خلاص. متأكد؟",
      "ads.report": "بلّغ",
      "ads.reported": "تم إرسال البلاغ",
      "ads.confirmReport": "البلاغ بيخفي الإعلان بعد ٣ بلاغات، والناس اللي بتبلّغ غلط بتتحاسب.",
      "ads.t.cairo": "القاهرة",
      "ads.t.giza": "الجيزة",
      "ads.t.alex": "الإسكندرية",
      "ads.t.ramadan10": "العاشر من رمضان",
      "ads.t.riyadh": "الرياض",
      "ads.t.jeddah": "جدة",
      "ads.t.dubai": "دبي",
      "ads.t.abudhabi": "أبوظبي",
      "ads.err.auth": "سجّل الدخول بـ Pi الأول.",
      "ads.err.fields": "راجع البيانات: فيه خانة ناقصة أو طويلة عن الحد.",
      "ads.err.photos": "أضف من صورة لـ٤ صور.",
      "ads.err.image": "الصورة مش مقروءة. جرّب صورة تانية.",
      "ads.err.number": "اكتب الرقم بمفتاح الدولة، مثال +201012345678.",
      "ads.err.limit": "تقدر تنشر ٥ إعلانات في اليوم.",
      "ads.err.upload": "تعذر رفع الصورة. جرّب تاني.",
      "ads.err.db": "تعذر الحفظ. جرّب تاني.",
      "ads.err.id": "الإعلان مش موجود.",
      "ads.err.forbidden": "الإعلان مش بتاعك أو خلص خلاص.",
      "ads.err.reported": "سبق إنك بلّغت عن الإعلان ده.",
      "ads.err.blocked": "المحتوى ده ممنوع في لوكا: سياسة أو دين أو نصب.",
      "ads.showNumber": "اعرض الرقم",
      "ads.err.blockedWord": "الكلمة دي ممنوعة في لوكا: {word}",
      "product.signingIn": "جارٍ تسجيل الدخول...",
      "product.err.nosdk": "افتح الصفحة من جوه Pi Browser عشان تسجل الدخول.",
      "product.err.slow": "الدخول واخد وقت أطول من المعتاد. اقفل الصفحة وافتحها من Pi Browser تاني.",
      "purchases.signInBtn": "سجّل الدخول بـ Pi",
      "signin.title": "تسجيل الدخول بـ Pi",
      "signin.working": "بنسجّل دخولك...",
      "signin.ok": "تم تسجيل الدخول.",
      "signin.failed": "تسجيل الدخول مكتملش. جرّب تاني من الصفحة.",
      "signin.state": "الطلب ده مش صالح أو انتهت صلاحيته. ابدأ تسجيل الدخول من الصفحة تاني.",
      "signin.empty": "مفيش بيانات دخول في اللينك ده. ابدأ من الصفحة.",
      "signin.back": "الرجوع للسوق",
      "purchases.signingIn": "جارٍ تسجيل الدخول...",
      "purchases.signInFailed": "تعذر تسجيل الدخول. جرّب تاني.",
      "orders.status.paid": "مدفوع",
      "orders.status.paid_held": "مدفوع",
      "orders.status.pending": "لسه ما اتأكدش",
      "orders.status.delivered": "اتسلّم",
      "orders.status.released": "اتسلّم",
      "orders.status.cancelled": "ملغي",
      "pay.locked": "الدفع متوقف — راجع الإيصال",
      "pay.retrying": "التأكيد واخد وقت — بنحاول تاني...",
      "pay.paidNotRecorded": "الدفعة اتخصمت بس الطلب ما اتسجلش. متدفعش تاني، وابعتلنا الرقم ده: {id}",
      "pay.errorAfterCharge": "حصل خطأ بعد ما الفلوس اتخصمت: {msg}. متدفعش تاني، وابعتلنا رقم الدفع اللي في الإيصال.",
      "ads.err.store_not_configured": "الخدمة مش متظبطة على السيرفر.",
      "ads.err.method_not_allowed": "الطلب ده مش مسموح.",
      "ads.err.server": "حصل خطأ. جرّب تاني."
    },

    en: {
      "lang.switch": "عربي",
      "lang.current": "English",

      "page.home.title": "LOKA — Marketplace",
      "page.home.desc": "LOKA — Marketplace: browse products and services and pay in Pi.",
      "page.product.title": "Product — LOKA",
      "page.sell.title": "Sell a product — LOKA",
      "page.stats.title": "Loka numbers",
      "page.orders.title": "My orders — LOKA",
      "page.notfound.title": "Page not found — LOKA",

      "nav.signIn": "Sign in with Pi",
      "nav.signingIn": "Signing in...",
      "nav.orders": "My orders (seller)",
      "nav.home": "Home",
      "footer.tagline": "LOKA — Marketplace",
      "footer.privacy": "We store your Pi username and UID, page visits, orders and reviews. The details are on the terms and privacy page.",
      "footer.rights": "© 2026 LOKA",
      "testnet.badge": "Testnet environment",

      "home.welcome": "Welcome to",
      "home.sub": "Your marketplace for products, services and opportunities.",
      "home.explore": "Explore the market",
      "home.sell": "Sell anything",
      "home.cats": "Browse categories",
      "home.products": "Available products",
      "home.luck.title": "A message of hope",
      "home.luck.banner": "A message of hope is waiting for you — {price} Pi",
      "home.appRating.bar": "App rating",
      "home.appRating.none": "No ratings yet",
      "home.appRating.one": "1 review",
      "home.appRating.count": "{n} reviews",
      "home.appRating.rate": "Rate the app",
      "home.appRating.edit": "Edit your rating",
      "home.appRating.title": "Rate the app",
      "home.appRating.note": "Your rating appears right away. Abusive comments are removed after review.",
      "home.appRating.ph": "Your comment (optional)",
      "home.appRating.send": "Send rating",
      "home.appRating.sending": "Sending...",
      "home.appRating.cancel": "Cancel",
      "home.appRating.stars": "Pick 1 to 5 stars.",

      "tag.all": "All",
      "tag.digital": "Digital",
      "tag.services": "Services",
      "tag.design": "Design",
      "tag.other": "Other",
      "tag.luck": "Hope",

      "search.ph": "Search products...",
      "products.loading": "Loading products...",
      "products.empty": "No products in this category.",
      "products.noSearch": "No products match your search.",

      "product.loading": "Loading the product...",
      "product.notFound": "Product not found.",
      "product.backToMarket": "Back to the market",
      "product.loadError": "Could not load the product. Try again.",
      "product.add": "Add to cart",
      "product.buy": "Buy now",
      "product.buyOnly": "Buy the product",
      "product.seller": "Seller:",
      "product.priceNote": "The price is in Pi.",
      "product.noRatings": "No ratings yet",
      "product.ratingLine": "{avg} / 5 · {n}",
      "product.reviewsTitle": "Buyer reviews ({n})",
      "product.reviewsEmpty": "No ratings yet. The first one comes from a buyer.",
      "product.reviewUser": "User",
      "product.reviewTitle": "Rate this product",
      "product.reviewPh": "Your experience with the product (optional)",
      "product.reviewSend": "Send rating",
      "product.reviewSending": "Sending...",
      "product.reviewBuyersOnly": "Reviews are for buyers only. Buy the product first, then you can rate it.",
      "product.reviewSignIn": "Sign in with Pi to rate this product.",
      "product.added": "Added to cart.",
      "product.goCart": "Go to the cart and pay",
      "product.signInToPay": "Sign in with Pi to complete the payment",
      "product.luckOnce": "Your message arrives once — this is it.",
      "product.seeLuck": "See your message —",
      "product.rateIt": "Rate this product",
      "product.onlyBuyers": "Only buyers can rate.",

      "reviews.one": "{n} review",
      "reviews.many": "{n} reviews",

      "cart.title": "Cart",
      "purchases.paid": "Paid",
      "purchases.delivered": "Delivered",
      "purchases.confirm": "I got it — confirm delivery",
      "purchases.confirmed": "Done, delivery confirmed.",
      "purchases.confirmFailed": "We could not save that, please try again.",
      "nav.purchases": "My purchases",
      "nav.legal": "Terms and privacy",
      "page.purchases.title": "My purchases — LOKA",
      "page.legal.title": "Terms and privacy — LOKA",
      "sell.closed": "This page is for the owner right now: the store sells Loka's own products at this stage.",
      "sell.signInPrompt": "Sign in with Pi to list your product. If you are opening this page in a normal browser, open the link inside Pi Browser.",
      "purchases.title": "My purchases",
      "purchases.subtitle": "Every order is kept in the database, so you can reopen the delivery any time.",
      "purchases.signIn": "Sign in with Pi to see your purchases.",
      "purchases.needBrowser": "Open this link inside Pi Browser.",
      "purchases.loading": "Loading your purchases...",
      "purchases.none": "No purchases yet.",
      "purchases.failed": "Could not load your purchases right now.",
      "purchases.amount": "Amount",
      "purchases.date": "Date",
      "purchases.status": "Status",
      "purchases.show": "Show delivery",
      "purchases.hide": "Hide delivery",
      "purchases.noDelivery": "No saved delivery for this product.",
      "purchases.paid": "Paid",
      "purchases.pending": "Pending",
      "legal.title": "Terms and privacy",
      "legal.updated": "Last updated: 29 December 2026",
      "legal.terms.h": "Terms of use",
      "legal.terms.p": "Loka is a store that sells digital products for Pi, run by the Loka team. At this stage every product on sale is Loka's own.\nAn order is recorded against your Pi account once the payment completes, and the delivery appears on your purchases page and on the page right after purchase.\nReselling or republishing the content is not allowed. Prices are in Pi and can change without notice.\nWe may stop any account that abuses the store.",
      "legal.privacy.h": "Privacy",
      "legal.privacy.p": "We store: your Pi username and UID, the time of each sign-in, page visits (with a random id kept in your browser), orders (payment id, product, amount, status, date) and any review you write.\nWe do not store an email address, a phone number or card details.\nData lives in Supabase and is used to run the store, show your purchases and produce aggregate numbers.\nYou can ask us to delete your data through the contact below.",
      "legal.refund.h": "Refunds",
      "legal.refund.p": "Products are digital and delivered immediately. If the delivery never arrived or does not work, contact us within 7 days of the payment with the payment id and we refund in Pi.\nThe daily hope message is delivered once and shown immediately, so it is not refundable once shown.",
      "legal.security.h": "Security",
      "legal.security.p": "If you find a security problem in the store, write to lokaromany87@gmail.com with SECURITY at the start of the subject and tell us what it is and how to reproduce it. We reply within 72 hours. Please do not test on someone else's account, and do not publish the problem before we have fixed it.",
      "legal.contact.h": "Contact",
      "legal.contact.p": "For a question or an order problem, write to lokaromany87@gmail.com and include the payment id.",
      "cart.empty": "Your cart is empty",
      "cart.total": "Total:",
      "cart.note": "Prices are in Pi.",
      "cart.pay": "Pay with Pi",
      "cart.remove": "Remove",
      "cart.line": "{name} × {qty} — {amount} Pi",
      "cart.added": "Added to cart.",

      "order.title": "Payment complete",
      "order.products": "Items:",
      "order.amount": "Amount:",
      "order.txid": "Transaction:",
      "order.paymentId": "Payment ID:",
      "order.done": "Done",
      "order.yourItem": "Your item",
      "order.keep": "Keep this page open or copy it now.",

      "pay.preparing": "Preparing payment...",
      "pay.approving": "Approving the payment...",
      "pay.approved": "Payment approved. Confirm it in your Pi wallet.",
      "pay.approveFailed": "The server could not approve the payment: {msg}. Do not start another payment before this one is reviewed.",
      "pay.notApproved": "The payment was not approved, so it cannot be confirmed from the app.",
      "pay.confirming": "Confirming the payment...",
      "pay.notConfirmed": "The server did not confirm the payment.",
      "pay.grantFailed": "The payment went through but the order was not recorded. Send us this payment id: {id}",
      "pay.confirmed": "Payment confirmed.",
      "pay.confirmFailed": "Could not confirm the payment on the server: {msg}. Keep the payment details and do not pay again.",
      "pay.cancelled": "The payment was cancelled.",
      "pay.error": "Payment error: {msg}",
      "pay.startError": "Could not start the payment: {msg}",
      "pay.needApproval": "Approve the payment permission in Pi once before paying.",
      "pay.invalidAmount": "Invalid payment amount.",
      "pay.sdkNotReady": "Pi SDK is not ready. Open the app inside Pi Browser.",
      "pay.signInFirst": "Sign in with Pi first.",
      "pay.cartEmpty": "Your cart is empty.",
      "pay.preparingWallet": "Preparing payment...",

      "auth.openApp": "Open LOKA inside Pi Browser to use Pi services.",
      "auth.openLink": "Open this link inside Pi Browser",
      "auth.incomplete": "Sign-in details are incomplete.",
      "auth.signedIn": "Signed in with Pi.",
      "auth.failed": "Sign-in failed: {msg}",
      "auth.needSell": "Sign in with Pi first so you can list your item.",
      "auth.needRate": "Sign in with Pi first to rate the app.",
      "auth.need": "Sign in with Pi first.",
      "auth.incompletePayment": "There is an unfinished payment; it will be checked after sign-in.",
      "auth.incompleteChecked": "The earlier payment was checked.",
      "auth.incompleteNeedsReview": "The earlier payment needs review.",
      "auth.incompleteFailed": "Could not check the earlier payment: {msg}",
      "auth.signInAgain": "Sign in again.",

      "sell.title": "Sell a product",
      "sell.hint": "List your product or service. It appears in the store right away and is reviewed daily.",
      "sell.name": "Product name",
      "sell.description": "Description",
      "sell.details": "Details (optional)",
      "sell.delivery": "Delivery (optional)",
      "sell.price": "Price in Pi",
      "sell.category": "Category",
      "sell.image": "Product image (required)",
      "sell.publish": "Publish the product",
      "sell.publishing": "Publishing the product...",
      "sell.published": "Product published. It is now in the store.",
      "sell.phName": "Example: logo design",
      "sell.phDescription": "Describe exactly what the buyer gets, and why they should buy from you",
      "sell.phDetails": "Example: size, format, delivery time",
      "sell.phDelivery": "A link, a code or the content — the buyer sees it after paying",
      "sell.signedIn": "Signed in. Fill in the product details and publish.",
      "sell.needBrowser": "Open this page inside Pi Browser to sign in.",
      "sell.imagePreview": "Image preview",
      "sell.imageReadError": "Could not read the image.",
      "sell.imageBad": "The image is not readable.",

      "stats.title": "Loka numbers",
      "stats.private": "Private page.",
      "stats.checking": "Checking...",
      "stats.visitorsToday": "Visitors today",
      "stats.totalVisitors": "Total visitors",
      "stats.piUsers": "Pi sign-ins",
      "stats.piUsersList": "Pi sign-ins",
      "stats.lastUpdated": "Last updated: {when}",
      "stats.none": "Nobody has signed in yet.",
      "stats.denied": "This page is private.",
      "stats.deniedSub": "Open it in Pi Browser with an allowed account, or with the link that carries the key.",
      "stats.notFound": "Page not found",
      "stats.notFoundSub": "Nothing here.",

      "orders.title": "My orders",
      "orders.subtitle": "Orders placed on your products, and your share of each sale after the 10% platform fee.",
      "orders.signIn": "Sign in with Pi to see your orders.",
      "orders.signingIn": "Signing in...",
      "orders.needBrowser": "Open this page inside Pi Browser to sign in.",
      "orders.loading": "Loading orders...",
      "orders.none": "No orders on your products yet.",
      "orders.failed": "Could not load the orders. Try again.",
      "orders.count": "Orders",
      "orders.gross": "Total sales",
      "orders.fee": "Platform fee",
      "orders.net": "Your share",
      "orders.buyer": "Buyer",
      "orders.qty": "Qty",
      "orders.amount": "Amount",
      "orders.paid": "paid",
      "orders.product": "Product",
      "orders.date": "Date",

      "status.active": "Available",
      "status.hidden": "Hidden",
      "status.sold_out": "Sold out",

      "toast.close": "Close",
      "dialog.ok": "OK",
      "dialog.cancel": "Cancel",

      "error.generic": "Something went wrong. Try again.",
      "error.network": "The network is unavailable. Try again.",
      "error.unauthorized": "Sign in again.",
      "error.forbidden": "That action is not allowed.",
      "error.not_found": "That item does not exist.",
      "error.invalid_id": "The request is invalid.",
      "error.invalid_product": "The product is invalid.",
      "error.invalid_name": "The product name must be 3 to 80 characters.",
      "error.invalid_description": "The description must be 20 to 800 characters.",
      "error.invalid_details": "The details are too long. Keep them under 200 characters.",
      "error.invalid_category": "Pick a valid category.",
      "error.delivery_required": "A digital product needs something to deliver: a link, a code or the content itself.",
      "error.invalid_price": "The price must be between 0.01 and 1000 Pi.",
      "error.invalid_image": "Unsupported image format. Use PNG, JPG or WebP.",
      "error.invalid_comment": "That comment is not accepted. Edit it and try again.",
      "error.invalid_stars": "Pick 1 to 5 stars.",
      "error.image_required": "You must upload a product image.",
      "error.image_too_large": "The image is too large. Try a smaller one.",
      "error.image_upload_failed": "Could not upload the image. Try again.",
      "error.blocked_content": "This content is not allowed in the store.",
      "error.duplicate_product": "You already have a product with this name.",
      "error.not_buyer": "Only buyers can rate.",
      "error.already_bought": "You already bought this product.",
      "error.store_not_configured": "The store is not configured on the server.",
      "error.store_unavailable": "The store is unavailable right now. Try again.",
      "error.orders_unavailable": "Orders are unavailable right now. Try again.",
      "error.stats_failed": "Could not load the numbers. Try again.",
      "error.insert_failed": "Could not save the data. Try again.",
      "error.update_failed": "Could not update the data. Try again.",
      "error.unknown_op": "Unknown request.",
      "error.method_not_allowed": "That request is not allowed.",
      "error.missing_payment_id": "The payment ID is missing.",
      "error.missing_txid": "The payment confirmation is incomplete.",
      "error.server_misconfigured": "The service is not configured on the server.",
      "error.pi_api_error": "Could not reach the Pi service. Try again.",
      "error.amount_mismatch": "The amount does not match the order.",
      "error.unknown_products": "A product in the order does not exist.",
      "error.payment_not_found": "That payment does not exist.",
      "nav.ads": "Ads",
      "page.ads.title": "Sell anything — LOKA",
      "ads.title": "Sell anything",
      "ads.safety": "Classified ads between people. Pay on delivery only: pay once you have seen the item, and never send a deposit.",
      "ads.name": "Product name",
      "ads.phName": "Example: Samsung A15 phone",
      "ads.desc": "Description",
      "ads.phDesc": "Condition, size, and anything the buyer needs to know",
      "ads.country": "Country",
      "ads.city": "City",
      "ads.phCity": "Type the city (suggestions follow the country)",
      "ads.other": "Other",
      "ads.phOther": "Type it",
      "ads.price": "Price in π — paid on delivery",
      "ads.seller": "Seller name",
      "ads.phSeller": "Your Pi username, filled in for you",
      "ads.contactType": "How to reach you",
      "ads.whatsapp": "WhatsApp",
      "ads.phone": "Call",
      "ads.number": "Mobile number with country code",
      "ads.phNumber": "Example: +201012345678",
      "ads.photos": "Photos (1 to 4)",
      "ads.pickPhotos": "Choose photos",
      "ads.removePhoto": "Remove photo",
      "ads.photosChosen.one": "1 photo chosen",
      "ads.photosChosen.many": "{n} photos chosen",
      "ads.unit": "Pi",
      "ads.photoPreview": "Photo preview",
      "ads.post": "Post the ad",
      "ads.posting": "Posting...",
      "ads.posted": "The ad is posted.",
      "ads.signedIn": "Signed in. Fill the ad and post it.",
      "ads.signingIn": "Signing in...",
      "ads.err.nosdk": "Open the page inside Pi Browser to sign in.",
      "ads.err.slow": "Sign-in is taking longer than usual. Close the page and open it again from Pi Browser.",
      "ads.feedTitle": "The ads",
      "ads.expiry": "An ad closes after 30 days. When it sells, tap \"Sold\" to take it down.",
      "ads.loading": "Loading the ads...",
      "ads.empty": "No ads yet. Be the first.",
      "ads.more": "Show more",
      "ads.by": "Seller:",
      "ads.sold": "Sold",
      "ads.soldDone": "The ad is closed.",
      "ads.confirmSold": "The ad comes off the list. Are you sure?",
      "ads.report": "Report",
      "ads.reported": "Report sent",
      "ads.confirmReport": "Three reports hide an ad, and false reports count against the reporter.",
      "ads.t.cairo": "Cairo",
      "ads.t.giza": "Giza",
      "ads.t.alex": "Alexandria",
      "ads.t.ramadan10": "10th of Ramadan",
      "ads.t.riyadh": "Riyadh",
      "ads.t.jeddah": "Jeddah",
      "ads.t.dubai": "Dubai",
      "ads.t.abudhabi": "Abu Dhabi",
      "ads.err.auth": "Sign in with Pi first.",
      "ads.err.fields": "Check the fields: one is missing or too long.",
      "ads.err.photos": "Add 1 to 4 photos.",
      "ads.err.image": "That photo could not be read. Try another.",
      "ads.err.number": "Write the number with its country code, for example +201012345678.",
      "ads.err.limit": "You can post 5 ads a day.",
      "ads.err.upload": "The photo did not upload. Try again.",
      "ads.err.db": "Could not save. Try again.",
      "ads.err.id": "That ad does not exist.",
      "ads.err.forbidden": "That ad is not yours, or it is closed.",
      "ads.err.reported": "You already reported this ad.",
      "ads.err.blocked": "That content is not allowed on Loka: politics, religion or a scam.",
      "ads.showNumber": "Show number",
      "ads.err.blockedWord": "That word is not allowed on Loka: {word}",
      "product.signingIn": "Signing in...",
      "product.err.nosdk": "Open the page inside Pi Browser to sign in.",
      "product.err.slow": "Sign-in is taking longer than usual. Close the page and open it again from Pi Browser.",
      "purchases.signInBtn": "Sign in with Pi",
      "signin.title": "Sign in with Pi",
      "signin.working": "Signing you in...",
      "signin.ok": "You are signed in.",
      "signin.failed": "Sign-in did not finish. Try again from the page.",
      "signin.state": "This request is not valid or has expired. Start the sign-in from the page again.",
      "signin.empty": "This link carries no sign-in result. Start from the page.",
      "signin.back": "Back to the market",
      "purchases.signingIn": "Signing in...",
      "purchases.signInFailed": "Sign-in did not work. Try again.",
      "orders.status.paid": "paid",
      "orders.status.paid_held": "paid",
      "orders.status.pending": "not confirmed yet",
      "orders.status.delivered": "delivered",
      "orders.status.released": "delivered",
      "orders.status.cancelled": "cancelled",
      "pay.locked": "Payment stopped — check the receipt",
      "pay.retrying": "Confirmation is slow — trying again...",
      "pay.paidNotRecorded": "The money was taken but the order was not recorded. Do not pay again, and send us this id: {id}",
      "pay.errorAfterCharge": "Something failed after the money was taken: {msg}. Do not pay again, and send us the payment id on the receipt.",
      "ads.err.store_not_configured": "The service is not configured on the server.",
      "ads.err.method_not_allowed": "That request is not allowed.",
      "ads.err.server": "Something failed. Try again."
    }
  };

  var LANG = "ar";
  try { LANG = localStorage.getItem("loka_lang") === "en" ? "en" : "ar"; } catch (e) { LANG = "ar"; }

  function has(key) { return Object.prototype.hasOwnProperty.call(MSG[LANG] || {}, key); }

  function t(key, vars) {
    var table = MSG[LANG] || MSG.ar;
    var out = table[key];
    if (out == null) {
      console.warn("[i18n] missing key in " + LANG + ": " + key);
      out = MSG.ar[key];
      if (out == null) return key;
    }
    if (vars) {
      out = out.replace(/\{(\w+)\}/g, function (m, name) {
        return vars[name] == null ? "" : String(vars[name]);
      });
    }
    return out;
  }

  function count(keyBase, n) {
    var num = Number(n) || 0;
    return t(num === 1 ? keyBase + ".one" : keyBase + ".many", { n: num });
  }

  function errorKey(code) {
    var clean = String(code == null ? "" : code).trim();
    if (!clean) return "error.generic";
    var key = "error." + clean;
    return has(key) ? key : "error.generic";
  }

  function errorText(code) {
    if (code) console.error("[api error]", code);
    return t(errorKey(code));
  }

  function setLang(next) {
    LANG = next === "en" ? "en" : "ar";
    try { localStorage.setItem("loka_lang", LANG); } catch (e) {}
    apply();
  }

  function toggleLang() { setLang(LANG === "ar" ? "en" : "ar"); }

  function apply() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr";
    var titleEl = document.querySelector("title[data-i18n]");
    if (titleEl) document.title = t(titleEl.getAttribute("data-i18n")) + (window.LOKA_NETWORK === "testnet" ? " — Testnet" : "");
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      if (el.tagName === "TITLE") return;
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph")));
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
    });
    var meta = document.querySelector('meta[name="description"][data-i18n]');
    if (meta) meta.setAttribute("content", t(meta.getAttribute("data-i18n")));
    var btn = document.getElementById("langToggle");
    if (btn) btn.textContent = t("lang.switch");
    if (window.LokaPage && typeof window.LokaPage.onLang === "function") window.LokaPage.onLang();
    scheduleScan();
  }

  function fmtDate(date) {
    var d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return "";
    try {
      return d.toLocaleString(LANG === "ar" ? "ar-EG" : "en-GB", { dateStyle: "short", timeStyle: "short" });
    } catch (e) {
      return d.toISOString().slice(0, 16).replace("T", " ");
    }
  }

  function fmtNumber(n) {
    return Number(n || 0).toLocaleString(LANG === "ar" ? "ar-EG" : "en-US");
  }

  /* ---- toast + dialog (replace alert/confirm) ---- */
  function ensureUi() {
    if (document.getElementById("lokaToastWrap")) return;
    var style = document.createElement("style");
    style.textContent =
      "#lokaToastWrap{position:fixed;inset-inline:0;bottom:18px;display:flex;flex-direction:column;align-items:center;gap:8px;z-index:120;pointer-events:none}" +
      ".loka-toast{background:#2b2140;color:#fff;border:1px solid #6b4f92;border-radius:12px;padding:12px 16px;font:14px Arial,sans-serif;max-width:92vw;box-shadow:0 8px 24px rgba(0,0,0,.45)}" +
      ".loka-toast.err{border-color:#a33;background:#3a1a24}" +
      ".loka-toast.ok{border-color:#3f8a5b;background:#173322}" +
      "#lokaDialogWrap{position:fixed;inset:0;background:rgba(8,6,14,.78);display:none;align-items:center;justify-content:center;padding:18px;z-index:130}" +
      "#lokaDialogWrap.open{display:flex}" +
      ".loka-dialog{background:#211a32;border:1px solid #49385c;border-radius:16px;padding:20px;max-width:420px;width:100%;font:14px Arial,sans-serif;color:#fff}" +
      ".loka-dialog h3{margin:0 0 8px;color:#f5bd45;font-size:17px}" +
      ".loka-dialog p{margin:0 0 14px;color:#d1c6df;line-height:1.7}" +
      ".loka-dialog .row{display:flex;gap:10px}" +
      ".loka-dialog button{flex:1;border:0;border-radius:10px;padding:11px;font-weight:bold;cursor:pointer}" +
      ".loka-dialog .ok{background:#f5bd45;color:#21143d}" +
      ".loka-dialog .cancel{background:#49304d;color:#fff}";
    document.head.appendChild(style);
    var wrap = document.createElement("div");
    wrap.id = "lokaToastWrap";
    wrap.setAttribute("aria-live", "polite");
    document.body.appendChild(wrap);
    var dw = document.createElement("div");
    dw.id = "lokaDialogWrap";
    dw.innerHTML = '<div class="loka-dialog" role="dialog" aria-modal="true"><h3></h3><p></p><div class="row"><button class="cancel"></button><button class="ok"></button></div></div>';
    document.body.appendChild(dw);
  }

  function toast(message, kind) {
    if (!document.body) return;
    ensureUi();
    var wrap = document.getElementById("lokaToastWrap");
    var el = document.createElement("div");
    el.className = "loka-toast" + (kind ? " " + kind : "");
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4200);
  }

  function confirmDialog(opts) {
    ensureUi();
    var wrap = document.getElementById("lokaDialogWrap");
    var title = opts && opts.title ? opts.title : "";
    var body = opts && opts.body ? opts.body : "";
    wrap.querySelector("h3").textContent = title;
    wrap.querySelector("p").textContent = body;
    var ok = wrap.querySelector(".ok");
    var cancel = wrap.querySelector(".cancel");
    ok.textContent = (opts && opts.ok) || t("dialog.ok");
    cancel.textContent = (opts && opts.cancel) || t("dialog.cancel");
    wrap.classList.add("open");
    return new Promise(function (resolve) {
      function done(value) {
        wrap.classList.remove("open");
        ok.onclick = null; cancel.onclick = null; wrap.onclick = null;
        resolve(value);
      }
      ok.onclick = function () { done(true); };
      cancel.onclick = function () { done(false); };
      wrap.onclick = function (e) { if (e.target === wrap) done(false); };
    });
  }

  /* ---- runtime scanner: warns in the console when the wrong script shows up ---- */
  var SCAN_TIMER = null;
  function scheduleScan() {
    clearTimeout(SCAN_TIMER);
    SCAN_TIMER = setTimeout(scan, 800);
  }

  function scan() {
    if (!document.body) return;
    var wrong = LANG === "ar" ? /[A-Za-z]{2,}/ : /[\u0600-\u06FF]/;
    var found = [];
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest("script,style,noscript,[translate='no'],[data-i18n-skip]")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = walker.nextNode())) {
      var text = (n.nodeValue || "").trim();
      if (!text) continue;
      if (!wrong.test(text)) continue;
      if (/^[\d\s.,:\/·×—\-+%()]+$/.test(text)) continue;
      found.push(text.slice(0, 80));
    }
    if (found.length) console.warn("[i18n] text in the wrong language (" + LANG + "):", found.slice(0, 20));
  }

  MSG.__ok = true;
  function isSandbox() { return window.LOKA_NETWORK === "testnet"; }

  function applyNetwork() {
    var banner = document.getElementById("netBanner");
    if (banner) banner.hidden = !isSandbox();
    apply();
  }

  /* One source of truth: the network flag comes from /config.js and is confirmed by the
     server env (PI_NETWORK). The payment flag, the banner and the page title all read it. */
  function resolveNetwork() {
    return fetch("/api/stats?op=config", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && (d.network === "testnet" || d.network === "mainnet")) window.LOKA_NETWORK = d.network;
      })
      .catch(function () {})
      .then(applyNetwork);
  }

  window.Loka = {
    t: t,
    count: count,
    errorText: errorText,
    errorKey: errorKey,
    setLang: setLang,
    toggleLang: toggleLang,
    apply: apply,
    resolveNetwork: resolveNetwork,
    applyNetwork: applyNetwork,
    isSandbox: isSandbox,
    fmtDate: fmtDate,
    fmtNumber: fmtNumber,
    toast: toast,
    confirm: confirmDialog,
    scan: scan,
    get lang() { return LANG; },
    __messages: MSG
  };
  window.t = t;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", apply);
  } else {
    apply();
  }
})();

/** Public-portal copy (EN / AR). Layout stays LTR — strings only. */

export const SCORA_LANG_STORAGE_KEY = 'scora_lang';

export const DICTIONARIES = {
  en: {
    'header.slogan': 'Earn Your Tier • Own Your Title',
    'header.signIn': 'Sign in',
    'header.signOut': 'Sign out',
    'header.myKnowledge': 'My Knowledge',
    'header.profile': 'Profile',

    'gateway.badge': 'System Gateway',
    'gateway.titleSelect': 'Select',
    'gateway.titlePortal': 'Portal',
    'gateway.subtitle': 'Choose your destination environment to proceed with operations.',
    'gateway.tcsTitle': 'TCS Portal',
    'gateway.tcsSub': '( Engineers )',
    'gateway.pqaTitle': 'PQA Portal',
    'gateway.pqaSub': '( Service Center )',
    'gateway.challengeTitle': 'SCORA Challenge',
    'gateway.challengeSub': '( Enter game code )',

    'tcs.badge': 'TCS Environment',
    'tcs.titleSelect': 'Select',
    'tcs.titleDivision': 'Division',
    'tcs.subtitle': 'Choose your TCS division (Mobile Experience, Digital Appliances, AV).',
    'tcs.backGateway': 'Back to Gateway',
    'tcs.mxTitle': 'MX Division',
    'tcs.mxSub': 'Mobile Experience',
    'tcs.daTitle': 'DA Division',
    'tcs.daSub': 'Digital Appliances',
    'tcs.avTitle': 'AV Division',
    'tcs.avSub': 'Audio · Visual',

    'pqa.badge': 'PQA Environment',
    'pqa.titleSelect': 'Select',
    'pqa.titleDivision': 'Division',
    'pqa.subtitle': 'Choose your division cluster.',
    'pqa.backGateway': 'Back to Gateway',
    'pqa.mxTitle': 'MX Division',
    'pqa.mxSub': 'Mobile Experience',
    'pqa.ceTitle': 'CE Division',
    'pqa.ceSub': 'Consumer Electronics',

    'nav.dashboard': 'Dashboard',
    'nav.search': 'Search',

    'signin.eyebrow': 'Sign in',
    'signin.title': 'Choose where to sign in',
    'signin.body': 'Staff use a GSPN account on the main portal. Admins open the separate Admin Portal login (same screen as /admin).',
    'signin.staffTitle': 'Staff account',
    'signin.staffBody': 'Engineer or front desk — GSPN / email / engineer code for My Knowledge and profile.',
    'signin.adminTitle': 'Admin portal',
    'signin.adminBody': 'Operations login for uploads, winners, surveys, and system tools.',
    'signin.bookmark': 'Bookmark tip: Admin Portal is always available at /admin',
    'signin.close': 'Close sign in options',

    'auth.login': 'Log in',
    'auth.signup': 'Sign up',
    'auth.loginId': 'GSPN, email, or engineer code',
    'auth.password': 'Password',
    'auth.loginHint':
      'After your code is linked once, you can sign in with GSPN, email, or engineer code — no need to re-enter the code every time.',
    'auth.role': 'Role — Engineer or Front desk',
    'auth.engineerCode': 'Engineer code (mandatory)',
    'auth.gspn': 'GSPN user ID',
    'auth.email': 'Email address',
    'auth.phone': 'Phone number',
    'auth.productLine': 'Product line — MX or CE (DA & AV)',
    'auth.passwordMin': 'Password (min 6)',
    'auth.confirmPassword': 'Confirm password',
    'auth.submitLogin': 'Log in',
    'auth.submitSignup': 'Create account',
    'auth.wait': 'Please wait…',
    'auth.employeeSignIn': 'Employee sign in',

    'lang.toggleToAr': 'Switch to Arabic',
    'lang.toggleToEn': 'Switch to English',
  },
  ar: {
    'header.slogan': 'احصد مستواك • وامتلك لقبك',
    'header.signIn': 'تسجيل الدخول',
    'header.signOut': 'تسجيل الخروج',
    'header.myKnowledge': 'معرفتي',
    'header.profile': 'الملف',

    'gateway.badge': 'بوابة النظام',
    'gateway.titleSelect': 'اختر',
    'gateway.titlePortal': 'البوابة',
    'gateway.subtitle': 'اختر بيئة الوجهة للمتابعة في العمليات.',
    'gateway.tcsTitle': 'بوابة TCS',
    'gateway.tcsSub': '( المهندسون )',
    'gateway.pqaTitle': 'بوابة PQA',
    'gateway.pqaSub': '( مركز الخدمة )',
    'gateway.challengeTitle': 'تحدي SCORA',
    'gateway.challengeSub': '( أدخل رمز اللعبة )',

    'tcs.badge': 'بيئة TCS',
    'tcs.titleSelect': 'اختر',
    'tcs.titleDivision': 'القسم',
    'tcs.subtitle': 'اختر قسم TCS (تجربة الموبايل، الأجهزة المنزلية، الصوت والصورة).',
    'tcs.backGateway': 'العودة إلى البوابة',
    'tcs.mxTitle': 'قسم MX',
    'tcs.mxSub': 'تجربة الموبايل',
    'tcs.daTitle': 'قسم DA',
    'tcs.daSub': 'الأجهزة المنزلية',
    'tcs.avTitle': 'قسم AV',
    'tcs.avSub': 'صوت · صورة',

    'pqa.badge': 'بيئة PQA',
    'pqa.titleSelect': 'اختر',
    'pqa.titleDivision': 'القسم',
    'pqa.subtitle': 'اختر مجموعة القسم.',
    'pqa.backGateway': 'العودة إلى البوابة',
    'pqa.mxTitle': 'قسم MX',
    'pqa.mxSub': 'تجربة الموبايل',
    'pqa.ceTitle': 'قسم CE',
    'pqa.ceSub': 'الإلكترونيات الاستهلاكية',

    'nav.dashboard': 'لوحة التحكم',
    'nav.search': 'بحث',

    'signin.eyebrow': 'تسجيل الدخول',
    'signin.title': 'اختر طريقة الدخول',
    'signin.body': 'الموظفون يستخدمون حساب GSPN على البوابة الرئيسية. المشرفون يفتحون تسجيل دخول بوابة الإدارة (نفس شاشة /admin).',
    'signin.staffTitle': 'حساب موظف',
    'signin.staffBody': 'مهندس أو استقبال — GSPN / بريد / كود المهندس لـ معرفتي والملف.',
    'signin.adminTitle': 'بوابة الإدارة',
    'signin.adminBody': 'دخول العمليات للرفع والفائزين والاستبيانات وأدوات النظام.',
    'signin.bookmark': 'تلميح: بوابة الإدارة متاحة دائماً على /admin',
    'signin.close': 'إغلاق خيارات الدخول',

    'auth.login': 'دخول',
    'auth.signup': 'إنشاء حساب',
    'auth.loginId': 'GSPN أو البريد أو كود المهندس',
    'auth.password': 'كلمة المرور',
    'auth.loginHint':
      'بعد ربط الكود مرة واحدة، يمكنك الدخول بـ GSPN أو البريد أو كود المهندس — دون إدخال الكود في كل مرة.',
    'auth.role': 'الدور — مهندس أو استقبال',
    'auth.engineerCode': 'كود المهندس (إلزامي)',
    'auth.gspn': 'معرف GSPN',
    'auth.email': 'البريد الإلكتروني',
    'auth.phone': 'رقم الهاتف',
    'auth.productLine': 'خط المنتج — MX أو CE (DA و AV)',
    'auth.passwordMin': 'كلمة المرور (٦ أحرف على الأقل)',
    'auth.confirmPassword': 'تأكيد كلمة المرور',
    'auth.submitLogin': 'دخول',
    'auth.submitSignup': 'إنشاء الحساب',
    'auth.wait': 'يرجى الانتظار…',
    'auth.employeeSignIn': 'دخول الموظف',

    'lang.toggleToAr': 'التبديل إلى العربية',
    'lang.toggleToEn': 'التبديل إلى الإنجليزية',
  },
};

export function translate(lang, key) {
  const table = DICTIONARIES[lang] || DICTIONARIES.en;
  return table[key] || DICTIONARIES.en[key] || key;
}

export function normalizeLang(value) {
  return value === 'ar' ? 'ar' : 'en';
}

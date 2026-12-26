import { Language, ModuleId } from "./types";

export const MODULE_LABELS: Record<ModuleId, Record<Language, string>> = {
  dashboard: { en: "Dashboard", mr: "डॅशबोर्ड", hi: "डैशबोर्ड" },
  billing: { en: "GST Billing & Invoicing", mr: "GST बिलिंग आणि इनव्हॉइस", hi: "GST बिलिंग और इनवॉइस" },
  quotations: { en: "Estimate & Quotation", mr: "कोटेशन / अंदाजपत्रक", hi: "कोटेशन / अनुमान" },
  challans: { en: "Delivery Challan", mr: "डिलिव्हरी चलन", hi: "डिलीवरी चालान" },
  purchase_sales: { en: "Purchase & Sales", mr: "खरेदी आणि विक्री", hi: "खरीद और बिक्री" },
  inventory: { en: "Inventory & Stock", mr: "इन्व्हेंटरी आणि स्टॉक", hi: "इन्वेंटरी और स्टॉक" },
  accounting: { en: "Expenses & Accounting", mr: "खर्च आणि अकाउंटिंग", hi: "खर्च और अकाउंटिंग" },
  payroll: { en: "Labour & Salary", mr: "कामगार हजेरी आणि पगार", hi: "मज़दूर हाज़िरी और वेतन" },
  cheque: { en: "Cheque Printing", mr: "चेक प्रिंटिंग", hi: "चेक प्रिंटिंग" },
  reports: { en: "Reports & Analytics", mr: "रिपोर्ट्स आणि विश्लेषण", hi: "रिपोर्ट और विश्लेषण" },
  pos: { en: "POS Billing", mr: "POS जलद बिलिंग", hi: "POS त्वरित बिलिंग" },
  parties: { en: "Party Ledger", mr: "ग्राहक / सप्लायर खाते", hi: "पार्टी खाता बही" },
  online_store: { en: "Online Store", mr: "ऑनलाइन स्टोअर", hi: "ऑनलाइन स्टोर" },
  admin_hub: { en: "Users, RBAC & Backup", mr: "वापरकर्ते आणि बॅकअप", hi: "यूज़र, RBAC और बैकअप" },
};

export const UI_TEXT: Record<string, Record<Language, string>> = {
  appName: {
    en: "Devlent ERP",
    mr: "डेव्हलेंट ERP",
    hi: "डेवलेंट ERP",
  },
  appSubtitle: {
    en: "Business Management & GST Billing",
    mr: "व्यवसाय व्यवस्थापन आणि GST बिलिंग",
    hi: "व्यापार प्रबंधन और GST बिलिंग",
  },
  loginHeading: {
    en: "Sign in to Devlent ERP",
    mr: "डेव्हलेंट ERP मध्ये लॉगिन करा",
    hi: "डेवलेंट ERP में लॉगिन करें",
  },
  loginSub: {
    en: "One unified login portal — permissions adapt automatically to each role.",
    mr: "एकच लॉगिन स्क्रीन — प्रत्येक रोलनुसार मेनू आणि परवानग्या आपोआप बदलतात.",
    hi: "एक ही लॉगिन स्क्रीन — हर रोल के अनुसार मेन्यू और अनुमतियाँ स्वतः बदलती हैं।",
  },
  quickDemoLogin: {
    en: "1-Click Role Demo Login (8 Roles)",
    mr: "१-क्लिक रोल डेमो लॉगिन (८ रोल्स)",
    hi: "१-क्लिक रोल डेमो लॉगिन (८ रोल्स)",
  },
  coreModules: {
    en: "Core ERP Modules (1–10)",
    mr: "मुख्य ERP विभाग (१–१०)",
    hi: "मुख्य ERP मॉड्यूल (१–१०)",
  },
  additionalModules: {
    en: "Extra & Admin Tools",
    mr: "अतिरिक्त आणि ॲडमिन टूल्स",
    hi: "अतिरिक्त और एडमिन टूल्स",
  },
  switchRole: {
    en: "Switch Role",
    mr: "रोल बदला",
    hi: "रोल बदलें",
  },
  resetDemo: {
    en: "Reset Demo",
    mr: "डेमो रिसेट",
    hi: "डेमो रीसेट",
  },
  logout: {
    en: "Sign Out",
    mr: "लॉगआउट",
    hi: "लॉगआउट",
  },
  allBranches: {
    en: "All Branches",
    mr: "सर्व शाखा",
    hi: "सभी शाखाएँ",
  },
  online: {
    en: "Cloud Synced",
    mr: "ऑनलाइन सिंक",
    hi: "ऑनलाइन सिंक",
  },
  offline: {
    en: "Offline Mode",
    mr: "ऑफलाइन मोड",
    hi: "ऑफलाइन मोड",
  },
  syncNow: {
    en: "Sync Now",
    mr: "आता सिंक करा",
    hi: "अभी सिंक करें",
  },
  exportCsv: {
    en: "Export Excel / CSV",
    mr: "Excel / CSV डाउनलोड",
    hi: "Excel / CSV डाउनलोड",
  },
  printPdf: {
    en: "Print / Save PDF",
    mr: "प्रिंट / PDF जतन",
    hi: "प्रिंट / PDF सेव",
  },
  readOnlyNotice: {
    en: "Read-Only Mode — Viewing & downloading reports enabled; editing is disabled for this role.",
    mr: "फक्त पाहण्याची परवानगी — रिपोर्ट्स डाउनलोड करू शकता, बदल/डिलीट बंद आहे.",
    hi: "रीड-ओनली मोड — केवल देखने और डाउनलोड की अनुमति है, बदलाव बंद है।",
  },
};

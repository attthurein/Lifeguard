import type { LanguageCode } from '@lifeguard/contracts';

export type ManualIconKey =
  | 'rocket'
  | 'home'
  | 'activity'
  | 'shield'
  | 'wallet'
  | 'lock'
  | 'help';

export interface ManualItem {
  heading: string;
  body: string;
  steps?: string[];
  tip?: string;
  warning?: string;
}

export interface ManualChapter {
  id: string;
  icon: ManualIconKey;
  title: string;
  summary: string;
  items: ManualItem[];
}

export const USER_MANUAL_CONTENT: Record<LanguageCode, ManualChapter[]> = {
  en: [
    {
      id: 'getting-started',
      icon: 'rocket',
      title: '1. Getting Started & Onboarding',
      summary: 'First-time setup, profile, language, and offline-first basics.',
      items: [
        {
          heading: 'First-Time Setup Wizard',
          body: 'When you open Lifeguard Finance for the first time, the 7-step Onboarding Setup opens automatically.',
          steps: [
            'Step 1–2: Review the welcome screen and financial protection goals.',
            'Step 3 (Required): Enter your Display Name and choose your Preferred Currency (43 ISO currencies supported).',
            'Step 4–6 (Optional): Add your household size, primary monthly income, essential expenses, and emergency savings — or tap "Skip for now" to go straight to the dashboard.',
            'Step 7: Review the privacy promise and tap "Open My Dashboard".',
          ],
          tip: 'You can update your Display Name, Household, or Currency anytime from Settings → Edit Household Profile.',
        },
        {
          heading: 'Bilingual Interface (English & Myanmar)',
          body: 'Switch between English and Myanmar (Unicode) anytime from Settings → Language. All screens, charts, labels, and this User Guide update immediately.',
        },
        {
          heading: '100% Offline & Local-First',
          body: 'Lifeguard Finance requires no account registration and never sends your financial records to any server. Each device keeps its own encrypted local vault.',
          tip: 'If you want to explore features first, open Settings → Load Sample Test Data (Preview). Your onboarding Display Name is preserved, and you can remove only the sample records anytime via Clear Sample Test Data.',
        },
      ],
    },
    {
      id: 'home-dashboard',
      icon: 'home',
      title: '2. Home Dashboard & Multi-Currency',
      summary: 'Net Worth, Cash Flow, privacy mask, quick currency switching, and exchange rates.',
      items: [
        {
          heading: 'Understanding Your Overview Cards',
          body: 'Home gives you an instant snapshot of your household finances:',
          steps: [
            'Total Net Worth = Total Assets − Total Liabilities.',
            'Monthly Cash Flow compares your income vs. expenses for the active currency.',
            'Financial Protection shows how many months of essential expenses your current emergency savings can cover.',
          ],
        },
        {
          heading: 'Hide / Show Financial Amounts',
          body: 'Tap the Eye icon in the top-right corner of Home (or Settings → Hide Financial Amounts) to mask all monetary values as •••••• when using the app in public.',
        },
        {
          heading: 'Quick Currency Switcher & Multi-Currency (All ~)',
          body: 'Records are stored in their original currency so historical figures never drift with exchange rates.',
          steps: [
            'Tap the currency badge (e.g. MMK ▾) on the Net Worth card to switch between currencies that hold your records.',
            'When you hold records in 2 or more currencies, an "All ~ / Single" toggle appears automatically.',
            'Choose "Single" for exact single-currency totals, or "All ~" to see an estimated combined Net Worth & Cash Flow converted using your offline Exchange Rates.',
            'Tap Settings → Exchange Rates (or the hint under Total Net Worth) to update rates like 1 USD = 4,500 MMK anytime offline.',
          ],
          tip: 'Switching currency never deletes your data — your records remain safely grouped under their original currency.',
        },
      ],
    },
    {
      id: 'activity-budgets',
      icon: 'activity',
      title: '3. Activity, Wallets, Analytics & Budgets',
      summary: 'Recording income, expenses, transfers, charts, budgets, and recurring rules.',
      items: [
        {
          heading: 'Adding Income, Expenses & Account Transfers',
          body: 'Open the Activity tab to record and manage daily cash flow:',
          steps: [
            'Tap + Income or + Expense, choose the Account/Wallet (Bank, Cash, KBZPay, WavePay, or custom), select a Category, and enter the amount (commas format automatically as you type, e.g. 1,500,000).',
            'Mark expenses as Essential (housing, food, utilities, healthcare) or Discretionary (entertainment, shopping) — Essential expenses power your Emergency Fund calculation.',
            'Use Transfer to move money between your own wallets (e.g. Bank → KBZPay). Transfers update wallet balances without inflating your Income or Expenses.',
          ],
        },
        {
          heading: 'Filtering, Search & Wallet Balances',
          body: 'Tap any Wallet card at the top of Activity to filter transactions to that wallet. Use the Month / Date Range / All Time bar, Search box, Type pills, and Category dropdown to find any record quickly.',
        },
        {
          heading: 'Analytics Charts & Quick Export',
          body: 'Switch to the Analytics sub-tab inside Activity to view your 6-Month Cash Flow Trend, Expense Category Breakdown, and 1-tap CSV / PDF export buttons.',
        },
        {
          heading: 'Monthly Budgets & Recurring Transactions',
          body: 'Switch to the Budgets & Auto sub-tab to stay ahead of monthly bills:',
          steps: [
            'Monthly Budgets: Set a monthly spending limit per category. Progress bars shift from Safe → Warning (80%+) → Exceeded (100%+).',
            'Recurring Transactions: Save repeating items (salary, rent, internet). When due, a Due Banner appears so you can post them into Activity with one tap.',
          ],
        },
      ],
    },
    {
      id: 'protection-center',
      icon: 'shield',
      title: '4. Financial Protection Center',
      summary: 'Emergency Fund calculator, What-If Risk Simulator, and Insurance Policy Vault.',
      items: [
        {
          heading: 'Emergency Fund Calculator',
          body: 'Calculates how many months your liquid emergency savings can cover your monthly essential expenses. Use quick presets (3, 6, 9, 12 months) or tap "Update Savings & Goal" to customize your target (1–36 months).',
        },
        {
          heading: 'What-If Financial Risk Simulator',
          body: 'Stress-test your household finances against unexpected life events before they happen:',
          steps: [
            'Pick a preset scenario: Job Loss, Medical Emergency, Breadwinner Loss, or Reduced Income.',
            'Tap "Adjust Inputs" to customize income reduction %, duration, one-time emergency cost, and expected insurance payout while watching the Live Preview Bar.',
            'Review the 12-month Runway Timeline to see which month savings would run out, and save snapshots to compare two scenarios side-by-side.',
          ],
        },
        {
          heading: 'Insurance Policy Vault',
          body: 'Keep all health, life, accident, property, and vehicle policies in one offline vault. Status badges (Active, Expiring Soon, Expired) update automatically based on expiry dates.',
        },
      ],
    },
    {
      id: 'assets-goals',
      icon: 'wallet',
      title: '5. Assets, Debt Payoff & Savings Goals',
      summary: 'Net worth tracking, Avalanche vs Snowball debt planner, and real-world Savings Goals.',
      items: [
        {
          heading: 'Assets & Liquidity Tiers',
          body: 'Record everything you own by category. Categories auto-assign liquidity (Cash & Bank → Liquid, Gold & Fixed Deposits → Semi-Liquid, Property & Vehicle → Illiquid), which you can adjust anytime.',
        },
        {
          heading: 'Liabilities & Debt Payoff Planner',
          body: 'Add loans, mortgages, or credit balances with interest rates and monthly payments. The Debt Payoff Planner automatically compares Avalanche (highest interest first — saves the most interest) vs. Snowball (smallest balance first — fastest early wins), with an optional extra monthly payment simulator.',
        },
        {
          heading: 'Savings Goals (Transfer + Earmarking)',
          body: 'Savings Goals follow the real-world earmarking standard:',
          steps: [
            'Create goals for House, Vehicle, Education, Travel, Business, or Other with an optional target date to see suggested monthly savings.',
            'The top summary shows "Reserved for Goals" vs. "Free Liquid Cash" from your liquid assets without double-counting Net Worth.',
            'Tap "Top Up" on any goal and select "Allocate From Account" (e.g. Bank or KBZPay) to increase the goal AND automatically log a Transfer entry in Activity — or choose "Tracker Only" to update progress without logging a transfer.',
          ],
        },
      ],
    },
    {
      id: 'security-backup',
      icon: 'lock',
      title: '6. Security, Backup, Reports & Reminders',
      summary: 'PIN & Biometric lock, encrypted .lgb.json backups, CSV/PDF reports, and offline alerts.',
      items: [
        {
          heading: 'App Lock (PIN + Biometrics + Auto-Lock)',
          body: 'Protect your financial data on your device from Settings → Security & Privacy:',
          steps: [
            'Enable PIN Lock: Enter and confirm a 4–8 digit PIN (tap the Eye icon to verify while typing).',
            'Enable Biometric Unlock (Face ID / Fingerprint) once PIN Lock is active.',
            'Choose an Auto-Lock Timeout (Immediate, 30s, 1m, or 5m). Disabling PIN requires verifying your current PIN.',
            'Screenshots and app-switcher previews are blocked automatically on Android & iOS.',
          ],
        },
        {
          heading: 'Encrypted Local Backup & Restore (.lgb.json)',
          body: 'Because data is stored locally on your device, create encrypted backups regularly:',
          steps: [
            'Tap Settings → Backup Data, enter and confirm a strong password (minimum 10 characters), and save/share the encrypted .lgb.json file to a safe place.',
            'To restore on the same or a new phone, tap Settings → Restore Data, pick your .lgb.json file, and enter your backup password.',
          ],
          warning: 'Lifeguard Finance cannot recover a forgotten backup password. Keep your backup password stored safely (e.g. in a password manager).',
        },
        {
          heading: 'CSV & Printable PDF Statements',
          body: 'Export UTF-8 Excel-compatible CSV spreadsheets or clean printable PDF financial statements from Settings → Data Management for any Month, Custom Date Range, or All Time.',
        },
        {
          heading: 'Privacy-Safe Offline Reminders',
          body: 'Enable Daily Expense Log, Policy Renewal, and Recurring Due reminders in Settings. Tap "Customize Schedule" to set your preferred reminder times and lead days. Notifications never display sensitive financial amounts.',
        },
      ],
    },
    {
      id: 'faq',
      icon: 'help',
      title: '7. FAQ & Troubleshooting',
      summary: 'Common questions about devices, currencies, backups, and data reset.',
      items: [
        {
          heading: 'How do I move my data to a new phone?',
          body: 'On your old phone, go to Settings → Backup Data to export an encrypted .lgb.json file. Transfer that file to your new phone (via Drive, email, USB, or AirDrop), open Lifeguard Finance → Settings → Restore Data, pick the file, and enter your backup password.',
        },
        {
          heading: 'Why did my numbers show 0 when I changed Default Currency?',
          body: 'Your data was NOT deleted! Records are grouped by their original currency. Tap the currency pill (e.g. USD ▾) on Home to switch back to your original currency (e.g. MMK), or toggle "All ~" to view a combined total across all currencies.',
        },
        {
          heading: 'Why does resetting data on one device not affect another device?',
          body: 'Lifeguard Finance is 100% local-first with no central cloud server. Each device or browser maintains its own independent local storage for maximum privacy.',
        },
        {
          heading: 'How do I permanently erase all local data?',
          body: 'Go to Settings → Danger Zone → Delete All Local Financial Data, type DELETE to confirm, and tap Delete. Make sure you have a backup first if you may need your records later.',
          warning: 'Deleting all local data is permanent and cannot be undone without an encrypted backup file.',
        },
      ],
    },
  ],
  my: [
    {
      id: 'getting-started',
      icon: 'rocket',
      title: '၁။ စတင်အသုံးပြုနည်း (Getting Started)',
      summary: 'ပထမဆုံးအကြိမ် ပြင်ဆင်ခြင်း၊ ပရိုဖိုင်၊ ဘာသာစကားနှင့် အော့ဖ်လိုင်းအခြေခံများ။',
      items: [
        {
          heading: 'ပထမဆုံးအကြိမ် ကနဦးပြင်ဆင်မှု (Onboarding)',
          body: 'Lifeguard Finance ကို ပထမဆုံးအကြိမ် ဖွင့်လိုက်တာနဲ့ အဆင့် (၇) ဆင့်ပါ Onboarding Setup အလိုအလျောက် ပွင့်လာပါမယ်။',
          steps: [
            'အဆင့် ၁–၂: ကြိုဆိုစာမျက်နှာနှင့် ငွေကြေးကာကွယ်မှု ရည်ရွယ်ချက်များကို ဖတ်ရှုပါ။',
            'အဆင့် ၃ (မဖြစ်မနေဖြည့်ရန်): သင့်အမည် (Display Name) နှင့် အဓိကငွေကြေး (ISO ငွေကြေး ၄၃ မျိုးထဲမှ) ရွေးချယ်ပါ။',
            'အဆင့် ၄–၆ (ထည့်လိုက): မိသားစုအချက်အလက်၊ လစဉ်ဝင်ငွေ၊ မဖြစ်မနေအသုံးစရိတ်နှင့် အရေးပေါ်စုငွေတို့ကို ဖြည့်နိုင်သလို "ကျော်သွားမည်" နှိပ်ပြီး တန်းဝင်နိုင်ပါတယ်။',
            'အဆင့် ၇: ကိုယ်ရေးလုံခြုံမှုအချက်အလက်ကို ဖတ်ပြီး "ပင်မစာမျက်နှာသို့ သွားမည်" ကို နှိပ်ပါ။',
          ],
          tip: 'သင့်အမည်၊ မိသားစုအချက်အလက်နှင့် ငွေကြေးတို့ကို အချိန်မရွေး ဆက်တင် → မိသားစု ပရိုဖိုင် ပြင်ဆင်မည် မှ ပြင်ဆင်နိုင်ပါတယ်။',
        },
        {
          heading: 'မြန်မာ / English ဘာသာစကား ပြောင်းလဲခြင်း',
          body: 'ဆက်တင် → ဘာသာစကား မှ မြန်မာ (Unicode) နှင့် English ကို အချိန်မရွေး ပြောင်းလဲနိုင်ပါတယ်။ စာမျက်နှာအားလုံးနှင့် ဤအသုံးပြုနည်းလမ်းညွှန်ပါ ချက်ချင်းပြောင်းလဲသွားပါမယ်။',
        },
        {
          heading: '၁၀၀% အော့ဖ်လိုင်းနှင့် ကိုယ်ပိုင်စက်တွင်းသိမ်းဆည်းမှု',
          body: 'အကောင့်ဖွင့်ရန် မလိုအပ်ဘဲ သင့်ငွေကြေးဒေတာများကို မည်သည့် Server သို့မျှ မပို့ပါ။ ဖုန်း/စက် တစ်လုံးချင်းစီထဲတွင်သာ ကုဒ်ဝှက်သိမ်းဆည်းထားပါတယ်။',
          tip: 'အရင်စမ်းကြည့်ချင်ရင် ဆက်တင် → နမူနာ စမ်းသပ်ဒေတာ ထည့်မည် (Preview) ကို နှိပ်စမ်းနိုင်ပါတယ်။ သင့် Onboarding အမည်ကို မပြောင်းဘဲ ဆက်သုံးပေးပြီး "နမူနာ စမ်းသပ်ဒေတာများ ဖျက်မည်" ဖြင့် နမူနာဒေတာသီးသန့် ပြန်ဖျက်နိုင်ပါတယ်။',
        },
      ],
    },
    {
      id: 'home-dashboard',
      icon: 'home',
      title: '၂။ ပင်မစာမျက်နှာနှင့် ငွေကြေးအများအပြား (Home & Multi-Currency)',
      summary: 'စုစုပေါင်းအသားတင်ပိုင်ဆိုင်မှု၊ လစဉ်ငွေစီးဆင်းမှု၊ ငွေပမာဏဖျောက်ခြင်းနှင့် ငွေလဲနှုန်း။',
      items: [
        {
          heading: 'ပင်မစာမျက်နှာ ကတ်များကို ဖတ်ရှုနည်း',
          body: 'ပင်မစာမျက်နှာ (Home) မှာ သင့်ငွေကြေးအခြေအနေကို တစ်ချက်တည်း မြင်နိုင်ပါတယ် —',
          steps: [
            'စုစုပေါင်း အသားတင်ပိုင်ဆိုင်မှု (Total Net Worth) = စုစုပေါင်းပိုင်ဆိုင်မှု − စုစုပေါင်းအကြွေးများ။',
            'လစဉ် ငွေဝင်ငွေထွက် (Monthly Cash Flow) မှာ ဝင်ငွေနှင့် အသုံးစရိတ် နှိုင်းယှဉ်ပြပေးပါတယ်။',
            'ငွေကြေးကာကွယ်မှု (Financial Protection) မှာ လက်ရှိအရေးပေါ်စုငွေဖြင့် ဘယ်နှစ်လ ခံနိုင်မလဲ ပြပေးပါတယ်။',
          ],
        },
        {
          heading: 'ငွေပမာဏများ ဖျောက်/ဖော် (Privacy Eye)',
          body: 'လူကြားထဲ App ဖွင့်သုံးတဲ့အခါ ညာဘက်အပေါ်က မျက်လုံးခလုတ် (သို့) ဆက်တင် → ငွေပမာဏများ ဖျောက်ထားမည် ကို နှိပ်ပြီး ဂဏန်းအားလုံးကို •••••• အဖြစ် ဖျောက်ထားနိုင်ပါတယ်။',
        },
        {
          heading: 'ငွေကြေးအမြန်ပြောင်းခြင်း (MMK ▾) နှင့် အားလုံးပေါင်းကြည့်ခြင်း (All ~)',
          body: 'မှတ်တမ်းတိုင်းကို မူလငွေကြေးအစစ်အတိုင်း သိမ်းထားလို့ ငွေလဲနှုန်းအတက်အကျကြောင့် အတိတ်စာရင်း မလွဲပါ။',
          steps: [
            'Net Worth ကတ်ညာဘက်အပေါ်က ငွေကြေးခလုတ် (ဥပမာ MMK ▾) ကို နှိပ်ပြီး မှတ်တမ်းရှိတဲ့ ငွေကြေးတွေကြား တစ်ချက်တည်း ပြောင်းကြည့်နိုင်ပါတယ်။',
            'ငွေကြေး ၂ မျိုးနှင့်အထက် မှတ်တမ်းရှိလာတာနဲ့ "အားလုံး ~ / တစ်မျိုးတည်း" ခလုတ် အလိုအလျောက် ပေါ်လာပါမယ်။',
            '"တစ်မျိုးတည်း" က ရွေးထားတဲ့ငွေကြေးသီးသန့် အတိအကျပြပြီး၊ "အားလုံး ~" က သင့်ကိုယ်ပိုင် ငွေလဲနှုန်းဖြင့် ငွေကြေးအားလုံးကို ခန့်မှန်းပေါင်းတွက်ပြပေးပါတယ်။',
            'ဆက်တင် → ငွေလဲနှုန်းများ (Exchange Rates) မှာ 1 USD = 4,500 MMK စသည်ဖြင့် အော့ဖ်လိုင်းအတိုင်း အချိန်မရွေး ပြင်ထည့်နိုင်ပါတယ်။',
          ],
          tip: 'ငွေကြေးပြောင်းလိုက်သော်လည်း ရှိပြီးသားဒေတာများ လုံးဝမပျက်သွားဘဲ မူလငွေကြေးပြန်ရွေးလျှင် အကုန်ပြန်မြင်ရပါမယ်။',
        },
      ],
    },
    {
      id: 'activity-budgets',
      icon: 'activity',
      title: '၃။ မှတ်တမ်း၊ ပိုက်ဆံအိတ်၊ ဂရပ်နှင့် ဘတ်ဂျက် (Activity)',
      summary: 'ဝင်ငွေ/အသုံးစရိတ်/လွှဲပြောင်းမှု ထည့်နည်း၊ ခွဲခြမ်းစိတ်ဖြာမှု၊ ဘတ်ဂျက်နှင့် ပုံမှန်စာရင်း။',
      items: [
        {
          heading: 'ဝင်ငွေ၊ အသုံးစရိတ်နှင့် အကောင့်လွှဲပြောင်းမှု ထည့်နည်း',
          body: 'မှတ်တမ်း (Activity) tab မှာ နေ့စဉ်ငွေဝင်ငွေထွက်များကို အလွယ်တကူ မှတ်နိုင်ပါတယ် —',
          steps: [
            '+ ဝင်ငွေ သို့မဟုတ် + အသုံးစရိတ် နှိပ်ပြီး အကောင့်/ပိုက်ဆံအိတ် (ဘဏ်၊ ငွေသား၊ KBZPay၊ WavePay စသည်) နှင့် အမျိုးအစားရွေးပါ။ ငွေပမာဏ ရိုက်ထည့်လိုက်တာနဲ့ 1,500,000 လို အလိုအလျောက် comma ခွဲပြပေးပါမယ်။',
            'အသုံးစရိတ်များကို မဖြစ်မနေ (Essential) နှင့် စိတ်ကြိုက် (Discretionary) ခွဲမှတ်ပါ — မဖြစ်မနေအသုံးစရိတ်များဖြင့် Emergency Fund ကို တွက်ပေးပါတယ်။',
            'ကိုယ့်အကောင့်အချင်းချင်း ငွေလွှဲရင် (ဥပမာ Bank → KBZPay) "လွှဲပြောင်းမှု (Transfer)" ကို သုံးပါ — လစဉ်ဝင်ငွေ/အသုံးစရိတ် မဖောင်းပွဘဲ အကောင့်လက်ကျန်ပဲ မှန်ကန်စွာ ပြောင်းပေးပါတယ်။',
          ],
        },
        {
          heading: 'ရှာဖွေခြင်း၊ ကာလစစ်ထုတ်ခြင်းနှင့် Wallet လက်ကျန်',
          body: 'အပေါ်က ပိုက်ဆံအိတ်ကတ် တစ်ခုခုကို နှိပ်လိုက်ရင် အဲ့ဒီအကောင့်ရဲ့ စာရင်းသီးသန့် စစ်ထုတ်ပြပေးပါမယ်။ လအလိုက် / ရက်စွဲအပိုင်းအခြား / အားလုံး၊ Search box နှင့် Category dropdown တို့ဖြင့် အမြန်ရှာနိုင်ပါတယ်။',
        },
        {
          heading: 'ခွဲခြမ်းစိတ်ဖြာမှု ဂရပ်များ (Analytics)',
          body: 'Activity ထဲက "ခွဲခြမ်းစိတ်ဖြာမှု" sub-tab မှာ ၆ လစာ ငွေဝင်ငွေထွက် Trend ဂရပ်၊ အမျိုးအစားအလိုက် အသုံးစရိတ် ခွဲဝေမှုနှင့် CSV / PDF အမြန်ထုတ်ခလုတ်များ ပါဝင်ပါတယ်။',
        },
        {
          heading: 'လစဉ်ဘတ်ဂျက်နှင့် ပုံမှန်စာရင်း (Budgets & Auto)',
          body: 'Activity ထဲက "ဘတ်ဂျက်နှင့် ပုံမှန်" sub-tab မှာ လစဉ်အသုံးစရိတ် ထိန်းချုပ်နိုင်ပါတယ် —',
          steps: [
            'လစဉ်ဘတ်ဂျက်: အမျိုးအစားအလိုက် လစဉ်ကန့်သတ်ပမာဏ သတ်မှတ်ထားရင် ၈၀% ကျော် (သတိပေး) နှင့် ၁၀၀% ကျော် (ကျော်လွန်) အရောင်ပြောင်း သတိပေးပါမယ်။',
            'ပုံမှန်စာရင်း (Recurring): လစာ၊ အိမ်လခ၊ အင်တာနက်ဘေလ် စတဲ့ ပုံမှန်စာရင်းများ ထည့်ထားရင် ရက်စေ့တဲ့အခါ တစ်ချက်နှိပ်ရုံနဲ့ စာရင်းတန်းသွင်းနိုင်ပါတယ်။',
          ],
        },
      ],
    },
    {
      id: 'protection-center',
      icon: 'shield',
      title: '၄။ ငွေကြေးကာကွယ်မှု စင်တာ (Protection)',
      summary: 'အရေးပေါ်ရန်ပုံငွေ တွက်ချက်မှု၊ What-If ဘေးအန္တရာယ်စမ်းသပ်မှုနှင့် အာမခံစာချုပ်များ။',
      items: [
        {
          heading: 'အရေးပေါ်ရန်ပုံငွေ တွက်ချက်မှု (Emergency Fund)',
          body: 'လက်ရှိ အရေးပေါ်စုငွေဖြင့် လစဉ်မဖြစ်မနေအသုံးစရိတ်ကို ဘယ်နှစ်လ ခံနိုင်မလဲ အလိုအလျောက် တွက်ပြပေးပါတယ်။ 3 / 6 / 9 / 12 လ အမြန်ရွေးခလုတ်များ (သို့) 1–36 လ ကိုယ်တိုင်သတ်မှတ်နိုင်ပါတယ်။',
        },
        {
          heading: 'What-If ငွေကြေးအန္တရာယ် စမ်းသပ်တွက်ချက်မှု (Risk Simulator)',
          body: 'မမျှော်လင့်ထားတဲ့ အခြေအနေများအတွက် ကြိုတင်စမ်းတွက်နိုင်ပါတယ် —',
          steps: [
            'အလုပ်ပြုတ်ခြင်း၊ ကျန်းမာရေးအရေးပေါ်၊ အိမ်ထောင်ဦးစီး ဆုံးရှုံးခြင်း သို့မဟုတ် ဝင်ငွေလျော့နည်းခြင်း တစ်ခုခု ရွေးပါ။',
            '"ထည့်သွင်းမှု ပြင်ဆင်မည်" ကို နှိပ်ပြီး ဝင်ငွေလျော့ %၊ ကာလ၊ တစ်ကြိမ်တည်းကုန်ကျစရိတ်နှင့် အာမခံလျော်ကြေးတို့ကို Live Preview ကြည့်ရင်း ချိန်ညှိပါ။',
            '၁၂ လစာ Runway Timeline မှာ ဘယ်လမှာ စုငွေကုန်မလဲ ကြည့်နိုင်ပြီး Snapshot သိမ်းကာ ၂ ခု ယှဉ်ကြည့်နိုင်ပါတယ်။',
          ],
        },
        {
          heading: 'အာမခံ စာချုပ်များ (Insurance Vault)',
          body: 'ကျန်းမာရေး၊ အသက်၊ မတော်တဆ၊ အိမ်နှင့် ကားအာမခံ စာချုပ်များကို တစ်နေရာတည်း သိမ်းထားနိုင်ပြီး သက်တမ်းကုန်ရက်အလိုက် Active / Expiring Soon / Expired အလိုအလျောက် ပြပေးပါတယ်။',
        },
      ],
    },
    {
      id: 'assets-goals',
      icon: 'wallet',
      title: '၅။ ပိုင်ဆိုင်မှု၊ အကြွေးနှင့် စုငွေပန်းတိုင် (Assets)',
      summary: 'ပိုင်ဆိုင်မှုခွဲဝေမှု၊ အကြွေးဆပ်အစီအစဉ်နှင့် Real-World စုငွေပန်းတိုင်။',
      items: [
        {
          heading: 'ပိုင်ဆိုင်မှုနှင့် ငွေဖော်နိုင်မှု အဆင့်များ',
          body: 'ငွေသား/ဘဏ် (Liquid)၊ ရွှေ/Fixed Deposit (Semi-Liquid)၊ အိမ်/မြေ/ကား (Illiquid) အလိုက် ပိုင်ဆိုင်မှုများ ထည့်သွင်းနိုင်ပြီး ခွဲဝေမှုရာခိုင်နှုန်းကို ဂရပ်ဖြင့် မြင်နိုင်ပါတယ်။',
        },
        {
          heading: 'အကြွေးဆပ် အစီအစဉ် (Debt Payoff Planner)',
          body: 'ချေးငွေနှင့် အရစ်ကျအကြွေးများကို အတိုးနှုန်းနှင့် လစဉ်ဆပ်ငွေ ထည့်သွင်းထားရင် Avalanche (အတိုးအများဆုံး အရင်ဆပ် — အတိုးအသက်သာဆုံး) နှင့် Snowball (အနည်းဆုံး အရင်ဆပ် — စိတ်ဓာတ်ခွန်အားအမြန်ဆုံး) ၂ မျိုးကို ယှဉ်ပြပေးပါတယ်။',
        },
        {
          heading: 'စုငွေပန်းတိုင်များ (Transfer + Earmarking)',
          body: 'စုငွေပန်းတိုင် (Savings Goals) သည် Real-World Earmarking စနစ်အတိုင်း အလုပ်လုပ်ပါတယ် —',
          steps: [
            'အိမ်၊ ကား၊ ပညာရေး၊ ခရီးသွား စသည်ဖြင့် ပန်းတိုင်ဖန်တီးပြီး ရည်မှန်းရက်စွဲထည့်ရင် လစဉ်စုသင့်သည့်ပမာဏကို တွက်ပြပေးပါတယ်။',
            'အပေါ်ပိုင်းမှာ "ပန်းတိုင်များအတွက် ဖယ်ထားငွေ" နှင့် "အလွတ်ကျန် ငွေသား/ဘဏ်" ကို Net Worth နှစ်ထပ်မတွက်ဘဲ ခွဲပြပေးပါတယ်။',
            '"စုငွေထပ်ထည့် (Top Up)" နှိပ်ရင် "ခွဲစုမည့် အကောင့်" (Bank / KBZPay စသည်) ရွေးပြီး ပန်းတိုင်ထဲတိုးသလို Activity (Transfer) ထဲမှာပါ မှတ်တမ်းအလိုအလျောက် တင်ပေးပါတယ် (မမှတ်ချင်ရင် "စာရင်းမှတ်သီးသန့်" ရွေးနိုင်ပါတယ်)။',
          ],
        },
      ],
    },
    {
      id: 'security-backup',
      icon: 'lock',
      title: '၆။ လုံခြုံရေး၊ Backup၊ ရှင်းတမ်းနှင့် သတိပေးချက်များ',
      summary: 'PIN နှင့် Biometric လော့ခ်၊ ကုဒ်ဝှက် Backup၊ CSV/PDF ထုတ်ယူခြင်းနှင့် အော့ဖ်လိုင်းသတိပေးချက်။',
      items: [
        {
          heading: 'App လော့ခ် (PIN + Biometric + Auto-Lock)',
          body: 'ဆက်တင် → လုံခြုံရေးနှင့် ကိုယ်ရေးလုံခြုံမှု မှ App ကို လော့ခ်ချနိုင်ပါတယ် —',
          steps: [
            'PIN လော့ခ်ဖွင့်ရန် ဂဏန်း ၄–၈ လုံးကို နှစ်ကြိမ်အတည်ပြု ရိုက်ထည့်ပါ (မျက်လုံးခလုတ်ဖြင့် စစ်ကြည့်နိုင်သည်)။',
            'PIN ဖွင့်ပြီးရင် လက်ဗွေ / Face ID (Biometric Unlock) ကို တွဲဖွင့်နိုင်ပါတယ်။',
            'Auto-Lock Timeout (ချက်ချင်း / ၃၀ စက္ကန့် / ၁ မိနစ် / ၅ မိနစ်) ရွေးနိုင်ပြီး PIN ပိတ်ချင်ရင် လက်ရှိ PIN ပြန်အတည်ပြုရပါမယ်။',
            'Android/iOS မှာ Screenshot ရိုက်ခြင်းနှင့် App Switcher preview များကို အလိုအလျောက် ပိတ်ထားပေးပါတယ်။',
          ],
        },
        {
          heading: 'ကုဒ်ဝှက် Backup သိမ်းဆည်းခြင်းနှင့် ပြန်သွင်းခြင်း (.lgb.json)',
          body: 'ဒေတာများသည် ဖုန်းထဲတွင်သာ ရှိသောကြောင့် ပုံမှန် Backup သိမ်းထားသင့်ပါတယ် —',
          steps: [
            'ဆက်တင် → ဒေတာ Backup သိမ်းမည် ကို နှိပ်ပြီး အနည်းဆုံး ၁၀ လုံးရှိ စကားဝှက်ကို နှစ်ကြိမ်အတည်ပြု ထည့်ကာ .lgb.json ဖိုင်ကို လုံခြုံရာတွင် သိမ်းထားပါ။',
            'ဖုန်းအသစ် သို့မဟုတ် ပြန်သွင်းလိုပါက ဆက်တင် → ဒေတာ ပြန်လည်ရယူမည် မှ .lgb.json ဖိုင်ကို ရွေးပြီး Backup စကားဝှက် ထည့်သွင်းပါ။',
          ],
          warning: 'Backup စကားဝှက် မေ့သွားပါက မည်သူမျှ ပြန်ဖွင့်ပေး၍ မရနိုင်ပါ။ စကားဝှက်ကို လုံခြုံစွာ မှတ်သားသိမ်းဆည်းထားပါ။',
        },
        {
          heading: 'CSV နှင့် PDF ငွေစာရင်းရှင်းတမ်း ထုတ်ယူခြင်း',
          body: 'ဆက်တင် → ဒေတာ စီမံခန့်ခွဲမှု မှ လအလိုက်၊ ရက်စွဲအပိုင်းအခြား သို့မဟုတ် အားလုံးအတွက် Excel ဖွင့်ကြည့်နိုင်သော UTF-8 CSV နှင့် Print/PDF ငွေစာရင်းရှင်းတမ်း ထုတ်ယူနိုင်ပါတယ်။',
        },
        {
          heading: 'အော့ဖ်လိုင်း သတိပေးချက်များ (Offline Reminders)',
          body: 'နေ့စဉ်မှတ်တမ်းသွင်းရန်၊ အာမခံသက်တမ်းတိုးရန်နှင့် ပုံမှန်စာရင်းများအတွက် သတိပေးချက် ဖွင့်ထားနိုင်ပြီး "အချိန်နှင့် ရက် ချိန်ညှိမည်" မှာ စိတ်ကြိုက်အချိန် ပြင်နိုင်ပါတယ်။ Notification ထဲတွင် ငွေပမာဏများ လုံးဝမဖော်ပြပါ။',
        },
      ],
    },
    {
      id: 'faq',
      icon: 'help',
      title: '၇။ အမေးများသော မေးခွန်းများ (FAQ)',
      summary: 'ဖုန်းပြောင်းခြင်း၊ ငွေကြေးပြောင်းခြင်း၊ စကားဝှက်နှင့် ဒေတာဖျက်ခြင်းဆိုင်ရာ အဖြေများ။',
      items: [
        {
          heading: 'ဖုန်းအသစ်ပြောင်းရင် ဒေတာတွေ ဘယ်လိုရွှေ့မလဲ?',
          body: 'ဖုန်းအဟောင်းမှာ ဆက်တင် → ဒေတာ Backup သိမ်းမည် ဖြင့် .lgb.json ဖိုင်ထုတ်ပြီး ဖုန်းအသစ်ထဲ ပို့ပါ။ ဖုန်းအသစ်မှာ ဆက်တင် → ဒေတာ ပြန်လည်ရယူမည် မှ အဲ့ဒီဖိုင်ကို ရွေးပြီး စကားဝှက်ထည့်လိုက်ရင် အကုန်ပြန်ရပါမယ်။',
        },
        {
          heading: 'Currency ပြောင်းလိုက်တာ ဂဏန်းတွေ 0 ဖြစ်သွားတာ ဒေတာပျက်သွားတာလား?',
          body: 'မပျက်သွားပါဘူး! မှတ်တမ်းများကို မူလငွေကြေးအလိုက် ခွဲသိမ်းထားတာဖြစ်လို့ Home အပေါ်က ငွေကြေးခလုတ် (ဥပမာ USD ▾) ကို နှိပ်ပြီး မူလငွေကြေး (MMK) ပြန်ရွေးရင် အကုန်ပြန်မြင်ရသလို "အားလုံး ~" ဖွင့်ပြီးလည်း ပေါင်းကြည့်နိုင်ပါတယ်။',
        },
        {
          heading: 'ဖုန်းမှာ Reset All Data လုပ်တာ PC မှာ ဘာလို့ မပျက်သွားတာလဲ?',
          body: 'Lifeguard Finance သည် Server မရှိသော ၁၀၀% Local-First စနစ်ဖြစ်လို့ ဖုန်းနှင့် PC တစ်လုံးချင်းစီမှာ ကိုယ်ပိုင်သီးခြားဒေတာ သိမ်းထားပါတယ်။ တစ်လုံးမှာ ဖျက်ရင် အဲ့ဒီစက်တစ်လုံးထဲကပဲ ပျက်ပါတယ်။',
        },
        {
          heading: 'စက်တွင်းဒေတာအားလုံး အပြီးတိုင် ဘယ်လိုဖျက်မလဲ?',
          body: 'ဆက်တင် → အန္တရာယ်ဇုန် (Danger Zone) → စက်တွင်းငွေကြေးဒေတာအားလုံး ဖျက်မည် ကို နှိပ်ပြီး DELETE ဟု ရိုက်ထည့်အတည်ပြုကာ ဖျက်နိုင်ပါတယ်။',
          warning: 'ဖျက်ပြီးပါက Encrypted Backup ဖိုင် မရှိလျှင် ပြန်လည်ရယူ၍ မရနိုင်ပါ။',
        },
      ],
    },
  ],
};

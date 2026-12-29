# SMNC Order Alert Server (Cloudflare Worker, free)

Customer ဖုန်းက အော်ဒါတင်လည်း ဆိုင်ရှင် Telegram + Viber ကို
သတိပေးချက် ရောက်အောင် server ကနေ ပို့ပေးသည်။
Token များ server secret ထဲမှာပဲ ရှိသည်၊ app ထဲမှာ မပါပါ။

## Deploy (တစ်ခါပဲ လုပ်ရန်)
1. cloudflare.com မှာ free account ဖွင့်ပါ။
2. PC မှာ: `npm install -g wrangler` ပြီးရင် `wrangler login`
3. ဒီ folder ထဲမှာ: `wrangler deploy`
   → `https://smnc-order-alert.<account>.workers.dev` URL ရမည်။
4. Secret များ ထည့်ပါ (တစ်ခုချင်း ရိုက်ထည့်ရန်):
   - `wrangler secret put ALERT_SHARED_SECRET` (ကိုယ်တိုင် သတ်မှတ်တဲ့ လျှို့ဝှက်စာသား)
   - `wrangler secret put TELEGRAM_BOT_TOKEN`
   - `wrangler secret put TELEGRAM_CHAT_ID`
   - `wrangler secret put VIBER_AUTH_TOKEN`
   - `wrangler secret put VIBER_RECEIVER_ID`
5. App ဆိုင်ရှင် settings → "Alert Server" အကွက်မှာ Worker URL နဲ့
   ALERT_SHARED_SECRET ကို ထည့်ပြီး သိမ်းပါ။ "စမ်းပို့ကြည့်မည်" နှိပ်စစ်ပါ။

Telegram/Viber တစ်ခုပဲ ချိတ်ထားလည်း ရသည်၊ ချိတ်ထားတဲ့ဘက်ကိုပဲ ပို့မည်။

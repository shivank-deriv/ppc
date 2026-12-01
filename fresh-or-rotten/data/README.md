# Broker data

One JSON file per brand in `brokers/`. The verdict engine (`lib/engine.js`) reads these files and
nothing else. There is no affiliate data in this directory, by design.

Rules, from the methodology spec:

- A value we could not establish is `null`. Never guess. `null` makes the check "unknown".
- Offers must describe an account a retail client in that country can actually open.
- A signal (fine, warning, revocation) needs a URL, or it is not recorded.

## File shape

```jsonc
{
  "id": "exness",                       // kebab-case, also the URL slug
  "name": "Exness",                     // retail brand name shown to users
  "listing_name": "Exness",             // name as spelled on the source listing
  "group_parent": "Exness Group",
  "domains": ["exness.com"],            // official domains only
  "founded": 2008,                      // year the brand started operating, or null
  "parent_status": {                    // S8: listed, bank-owned or publishes audited accounts
    "value": "listed|bank|audited|none|null",
    "detail": "LSE: IGG",
    "source": "https://..."
  },
  "entities": [
    {
      "id": "exness-sc",
      "legal_name": "Exness (SC) Ltd",
      "regulator": "FSA_SC",            // key in regulators.json
      "licence_no": "SD025",            // null if you are not sure of the exact number
      "register_url": "https://...",    // regulator register page (or its search page)
      "segregation": true,              // S4: stated in this entity's legal documents; null if unknown
      "negative_balance_protection": true, // S5; null if unknown
      "compensation": {"value": true, "detail": "Financial Commission, up to EUR 20,000", "source": "https://..."}, // S3
      "confidence": "high|medium|low"   // how sure you are of this entity record
    }
  ],
  "serves": {                           // which entity a NEW RETAIL client in that country contracts with
    "NG": {"entity": "exness-sc", "confidence": "high|low", "evidence": "https://...", "note": ""},
    "KE": {"entity": "exness-ke", "confidence": "high", "evidence": "https://...", "note": ""},
    "IN": {"entity": null, "confidence": "high", "evidence": "", "note": "Does not accept clients from India"}
    // keys: NG KE ZA IN ID MY VN BR MX CO. entity null = not available there.
  },
  "offer": {
    "default": {                        // the standard, lowest-tier account a new retail client gets
      "account_name": "Standard",
      "min_deposit_usd": 10,
      "eurusd_allin_pips": 1.0,         // typical spread + round-turn commission in pips, standard account
      "swap_free": true,                // a swap-free / Islamic account exists
      "withdrawal_fee": false,          // broker-side fee on the main local method
      "deposit_fee": false,
      "inactivity_fee_first_12m": false,
      "withdrawal_processing_hours": 24, // STATED broker processing time, in hours
      "min_withdrawal_usd": 10,
      "platforms": ["MT4", "MT5", "cTrader", "TradingView", "Proprietary"],
      "ios_app_id": "1359763701",       // numeric App Store id of the main trading app, or null
      "android_package": "com.exness.android.pa", // Google Play package of the main trading app, or null
      "demo_free": true,
      "products": {"fx_majors": true, "indices": true, "gold": true},
      "execution_policy_published": true,
      "deposit_bonus_lockin": false,    // S9: a deposit bonus whose withdrawal is tied to trading volume
      "live_chat": true,
      "digital_onboarding": true,
      "support_languages": ["en", "id", "vi", "pt", "es", "ms", "hi", "sw", "ar", "zh", "th", "fr"]
    },
    "by_entity": {"exness-ke": {"min_deposit_usd": 10}},   // only fields that differ
    "by_country": {
      "NG": {
        "local_methods": ["Local bank transfer (NGN)"],   // M1: local-currency bank transfer, mobile money or local e-wallet. [] if none, null if unknown
        "local_currency_account": true,                    // M4: account in local currency; null if unknown
        "conversion_markup_pct": null,                     // M4 alternative
        "accepts_local_id": true                           // O3: national ID accepted in digital onboarding; null if unknown
      }
    },
    "sources": {"fees": "https://...", "payments": "https://...", "accounts": "https://..."}
  },
  "signals": [
    {
      "type": "fine|sanction|warning_not_authorised|warning_fraud_clone|licence_revoked|insolvency|client_funds_misuse",
      "regulator": "CySEC",
      "country": "CY",                  // country of the regulator
      "date": "2024-05-14",
      "target": "which legal entity or domain it names",
      "summary": "one sentence",
      "url": "https://..."
    }
  ],
  "notes": "anything a reviewer must know, e.g. brand vs legal names",
  "observed": "2026-12-01"
}
```

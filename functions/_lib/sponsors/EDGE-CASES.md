# Sponsor payments — production edge-case matrix (12 Dec 2026)

Live test-mode evidence + automated tests. Production checkout stays
disabled until Dodo brand/compliance approval and live keys/products.

| Case | Expected | Evidence |
|---|---|---|
| USD card success (4242, US billing) | paid_pending_approval, never auto-live | Live test payment succeeded $49; webhook lifecycle tests |
| INR card, India billing | Dodo may refuse card method; status=failed, slot released | Live test: failed, booking failed, availability restored |
| Decline / insufficient funds / UPI failure | payment.failed releases hold + days | edge-matrix.test.mjs decline variants |
| UPI success (success@upi) | Same payment.succeeded path | Code path identical; not live-run (USD route succeeded first) |
| Adaptive currency INR+GST | Converted/taxed total accepted when product matches | Bug found+fixed 12 Dec; edge test. Amount/currency enforced only without product id |
| Amount mismatch (no product) | mismatch, not paid | lifecycle webhook tests |
| Currency mismatch (no product) | mismatch, not paid | edge-matrix test |
| Duplicate signed webhook | Idempotent by webhook-id | lifecycle tests |
| Unsigned / stale webhook | 401, no state change | lifecycle tests |
| Hold expiry (45 min) | Days freed, rebookable | lifecycle pending-expiry tests |
| Conflict after payment | Paid + reservation_conflict, approve needs shifted dates or refund; never double-live | edge-matrix test |
| Double-booking same slot/dates | 409 dates_unavailable | Live API + lifecycle tests |
| Reject paid | refund_pending, refund.succeeded releases | lifecycle tests |
| Approve then refund | Immediately not live; refund.failed restores | lifecycle tests |
| Admin wrong/missing token | 401 | Live API + lifecycle tests |
| Rate limit | 6th booking/hour/IP -> 429 | edge-matrix test |
| Invalid slot/date/duration/past | 400, nothing written | Live API + validation tests |
| Checkout disabled | 503 + email fallback, nothing reserved | lifecycle tests; production verified checkoutEnabled:false |

Open before live: Dodo brand/product review, compliance written
approval, live products/keys/webhook, rotate test key shared in chat,
remove test webhook secret from Production or replace with live secret,
success-banner return handling, owner phone check.

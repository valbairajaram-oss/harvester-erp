# 🚜 Harvester ERP (Android App + Company Website) — ફાઇનલ માસ્ટર પ્લાન

આ માસ્ટર પ્લાન તમારી `Harvestor Hisab.xlsx` ફાઈલ, નવા **RBAC (Super Admin, Admin, Staff + View-All Read-Only)**, **Entry Edit & Cash Handover Approval**, **3-બટન સ્ટાફ ડેશબોર્ડ**, **Email Forgot Password & 4-Digit PIN**, તેમજ **કંપની વેબસાઇટ (WhatsApp Contact Form + 15-20 ફોટાની ગેલેરી, Online Booking વગર)** મુજબ અપડેટ કરેલ છે.

---

## 🖼️ ૧. કસ્ટમ હાર્વેસ્ટર અને ખેતર ગેલેરી (Generated Preview Images)

વેબસાઇટના **Hero Slider** અને **Gallery Page (૧૫-૨૦ ફોટા)** માટેના કસ્ટમ ઇમેજ:

````carousel
![હાર્વેસ્ટર ફ્લીટ — વેબસાઇટ હીરો બેનર](C:/Users/satis/.gemini/antigravity/brain/d7c49f6b-29f2-4b2d-a15c-f04256266abc/hero_harvester_fleet_1798620560990.jpg)
<!-- slide -->
![ઘઉંના ખેતરમાં ચાલતું હાર્વેસ્ટર](C:/Users/satis/.gemini/antigravity/brain/d7c49f6b-29f2-4b2d-a15c-f04256266abc/gallery_wheat_harvester_1798620558669.jpg)
<!-- slide -->
![ખેડૂતોના ખેતરમાં હાર્વેસ્ટિંગ કામગીરી](C:/Users/satis/.gemini/antigravity/brain/d7c49f6b-29f2-4b2d-a15c-f04256266abc/gallery_farmer_field_1798620562910.jpg)
````

---

## 📱 ૨. એપ્લિકેશન પ્લેટફોર્મ અને ભાષા

- **ફક્ત Android (Phase 1):** અત્યારે માત્ર **Android App (React / Next.js + Capacitor APK)** જ બનાવવાની છે (iOS ની જરૂર નથી).
- **શુદ્ધ ગુજરાતી ભાષા:** શરૂઆતમાં આખી એપ ફક્ત **ગુજરાતી ભાષામાં** જ રહેશે જેથી સ્ટાફ સરળતાથી વાપરી શકે. (હિન્દી અને ઇંગ્લિશ — Multi-language — ભવિષ્યમાં પંજાબ/બહારના રાજ્યો માટે Phase 2 માં ઉમેરાશે).

---

## 🔐 ૩. રોલ (RBAC), યુઝર મેનેજમેન્ટ અને 4-Digit PIN સિક્યુરિટી

### A. રોલ-બેઝ્ડ એક્સેસ કંટ્રોલ (RBAC) & Multi-Tenant (`Admin = Company`) આઇસોલેશન

| રોલ (Role) | શું જોઈ શકશે? (Data Visibility) | મુખ્ય અધિકારો (Permissions) |
|---|---|---|
| **૧. Super Admin** *(રાખવાનો છે)* | બધી જ કંપનીઓ (`companies`), બધા Admin, સ્ટાફ અને મશીનનો ૧૦૦% ડેટા | નવા Admin/Company બનાવવા, User CRUD, Role/PIN Reset, Entry કંટ્રોલ, Full SaaS Reports & Subscription કંટ્રોલ |
| **૨. Admin (માલિક — Company Scope)** | **ફક્ત પોતાની કંપની (`company_id`)** હેઠળના તમામ હાર્વેસ્ટર, સ્ટાફ અને હિસાબ | મોબાઇલ નંબર + **4-Digit PIN** (બેંક એપની જેમ) થી લોગિન, Staff/Driver માસ્ટર CRUD, Dynamic Masters (મશીન, પાક, ગામ), **Entry Edit & Cash Approve/Reject**, **`View All` પરમિશન આપવી**, Excel/PDF Export |
| **૩. Staff (મશીન સાથે રહેતો વિશ્વાસુ માણસ)** | **ફક્ત પોતાની** એન્ટ્રીઓ અને પોતાના મશીન/ગામના બુકિંગ. *(જો Admin દ્વારા **`View All` (Read-Only)** પરમિશન મળેલી હોય તો બધા સ્ટાફ અને મશીનના ખાતા ફક્ત જોઈ શકશે — એડિટ/ડિલીટ નહીં)* | ફક્ત ૩ સરળ બટન: **બુકિંગ**, **નવી એન્ટ્રી**, **ખર્ચ** + જૂની એન્ટ્રી માટે Edit Request & Cash Handover એન્ટ્રી |
| **૪. ડ્રાઈવર (દા.ત. પંજાબી ડ્રાઈવર)** | **એપ્લિકેશન વાપરવાની નથી** (અલગ એપ લોગિન નહીં રહે) | તેમના ઉપાડ અને પગારની એન્ટ્રી **Staff અથવા Admin** કરશે |

> [!IMPORTANT]
> **કંપની આઇસોલેશન & સિનિયર સ્ટાફ 'View All' ફીચર:**
> - **Admin-A vs Admin-B:** એડમિન-A ના સ્ટાફ અને હિસાબ ફક્ત એડમિન-A ને જ દેખાશે; એડમિન-B ને બિલકુલ નહીં દેખાય.
> - **સિનિયર સ્ટાફ `'View All'` (Read-Only):** Admin ૧-ક્લિકથી કોઈ એક વિશ્વાસુ સિનિયર માણસને (દા.ત. ભીખુભાઈ) બધા જ સ્ટાફ અને મશીનના ખાતા **માત્ર જોવા (Read-Only)** ની પરમિશન આપી શકશે; તેઓ તેમાં કોઈ ફેરફાર કે ડિલીટ નહીં કરી શકે.
> - **Flexible Name Add:** કોઈ પણ Admin પોતાના સ્કોપમાં ગમે તેટલા સ્ટાફ/ડ્રાઈવર નામ ઉમેરી શકશે (લોગિન માટે માત્ર મોબાઇલ/ઈમેલ યુનિક રહેશે).

### B. યુઝર CRUD, પાસવર્ડ અને 4-Digit PIN લોગિન / રીસેટ
- **User CRUD:** Super Admin અને Admin નવા સ્ટાફ/યુઝર ઉમેરી શકશે, અપડેટ કરી શકશે, અને Soft Delete (`Inactive`) કરી શકશે.
- **Change Password & Email Forgot Password:**
  - પ્રોફાઇલમાંથી જૂનો પાસવર્ડ નાખી નવો પાસવર્ડ બદલી શકાશે.
  - લોગિન પર **"Forgot Password?"** દ્વારા રજીસ્ટર્ડ **Email** પર **6-Digit OTP** (અથવા Reset Link) મેળવી પાસવર્ડ રીસેટ કરી શકાશે.
- **4-Digit Quick PIN (બેંક એપની જેમ):**
  - પ્રથમ લોગિન (મોબાઇલ/Email + Password) પછી **4-Digit PIN** સેટ થશે. ત્યારબાદ રોજિંદા ઉપયોગમાં ૧ સેકન્ડમાં PIN વડે એપ ખૂલશે.
  - **PIN Reset:** *"Forgot PIN?"* દબાવી Password અથવા Email OTP થી વેરિફાય કરીને નવો PIN સેટ થઈ શકશે; Admin પણ કોઈપણ યુઝરનો PIN રીસેટ કરી શકશે.

---

## 📱 ૪. એન્ડ્રોઇડ એપ્લિકેશનના મોડ્યુલ્સ (`Harvestor Hisab.xlsx` મુજબ)

### A. એપ્રૂવલ સિસ્ટમ (૨ સૌથી મહત્વના ફીચર્સ)
1. **એન્ટ્રી એડિટ એપ્રૂવલ (`Entry Edit Approval`):**
   - સ્ટાફ નવી એન્ટ્રી કરી શકશે, પરંતુ જૂની એન્ટ્રી (દા.ત. ૧૫ દિવસ પહેલાની) જાતે એડિટ કે ડિલીટ નહીં કરી શકે.
   - ભૂલ સુધારવા માટે સ્ટાફ **`એડિટ રિક્વેસ્ટ` (Edit Request)** મૂકશે. જ્યાં સુધી Admin **Approve (ઓકે)** ન કરે ત્યાં સુધી સિસ્ટમમાં જૂનો જ ડેટા બતાવશે.
2. **રોકડ જમા (`Cash Handover`) એપ્રૂવલ:**
   - જ્યારે સ્ટાફ Admin ને અથવા બીજા ભાગીદારને (દા.ત. ભીખુભાઈને) રોકડા પૈસા આપે, ત્યારે સ્ટાફ એન્ટ્રી કરશે (`Pending Approval`) અને સામેવાળાને નોટિફિકેશન જશે.
   - જ્યાં સુધી Admin/ભાગીદાર **Accept / Approve** ન કરે, ત્યાં સુધી સ્ટાફના ખાતામાંથી રકમ કપાશે નહીં અને જમા ગણાશે નહીં.

### B. સ્ટાફ માટે સાદું ડેશબોર્ડ (ફક્ત ૩ મુખ્ય બટન)
સ્ટાફની સ્ક્રીન પર ગૂંચવણ ન થાય તે માટે ફક્ત **૩ જ મુખ્ય બટન** રહેશે:

1. **બુકિંગ (`Booking / To-Do List`):**
   - ખેડૂતનું નામ, ગામ, મોબાઇલ નંબર અને તારીખ.
   - જે મશીન એ ગામમાં હોય તેના સ્ટાફને ત્યાંના પેન્ડિંગ બુકિંગ તરત દેખાશે અને સીધો કોલ કરી શકશે.
   - કામ પૂરું થઈ જાય એટલે બુકિંગ લિસ્ટમાંથી નીકળી જશે, પણ **ખેડૂતનો મોબાઇલ નંબર અને ડેટા કાયમી સેવ રહેશે** (ભવિષ્યમાં WhatsApp માર્કેટિંગ માટે).
2. **નવી એન્ટ્રી (`Work Entry`):**
   - પાક (`ઘઉં`, `રાયડો`, `સોયાબીન`, `મગ`, `તલ`, `ચોખા` વગેરે), ખેડૂતનું નામ, ગામ, મોબાઇલ નંબર.
   - **વીઘા × ભાવ:** દા.ત. `2.5 × ભાવ` (ડિફોલ્ટ ભાવ ઓટોમેટિક આવશે, પણ કસ્ટમ ઘટાડો/વધારો કરી શકાશે).
   - **કુલ રકમ, મળેલી રકમ (`Paid`) અને બાકી રકમ (`Pending`):** બાકી રકમ આપોઆપ ઉઘરાણી લિસ્ટમાં જશે.
   - પેમેન્ટ થયે/બાકી રહે તો ખેડૂતને **WhatsApp પર બિલ/મેસેજ લિંક** મોકલવાનો ઓપ્શન.
   - **થર્ડ-પાર્ટી રિસીવ (`Received By`):** કામ એક મશીન/સ્ટાફે કર્યું હોય અને પૈસા બીજા કોઈએ લીધા હોય તે સિલેક્ટ કરવાનો વિકલ્પ.
3. **ખર્ચ (`Expense` — ફક્ત ૪ મુખ્ય કેટેગરી):**
   - **ડીઝલ:** રકમ, લિટર (ઓપ્શનલ), પંપનું નામ/ગામ (દા.ત. *લાલપુર HP પંપ*) અને બિલ નંબર (ઓપ્શનલ).
   - **ખાવા-પીવાનો ખર્ચ:** પરચુરણ ખર્ચ + વિગત (નોટ).
   - **ડ્રાઈવર ઉપાડ:** મશીન હાંકતા ડ્રાઈવરને આપેલો ઉપાડ/પગાર.
   - **સ્પેર પાર્ટ્સ / રિપેરિંગ:** બેરિંગ, પટ્ટો કે હાર્ડવેર દુકાનનો ખર્ચ.

### C. ડાયનેમિક માસ્ટર સેટઅપ (Admin & Super Admin દ્વારા મેનેજમેન્ટ)
- **Admin (પોતાની કંપની પૂરતું)** અને **Super Admin** એપ/વેબ પરથી તમામ માસ્ટર્સ **Add / Edit / Delete** કરી શકશે:
  - **મશીન (`Machines`):** પ્રીત, વિશાલ, સોનાલિકા વગેરે (૪ થી ૭ કે ૧૦+ હાર્વેસ્ટર).
  - **પાક (`Crops`) & ડિફોલ્ટ વીઘા ભાવ**, **ગામ (`Villages`)**, **ડ્રાઈવર્સ (`Drivers` — ઉપાડ/પગાર માટે)** અને **ખર્ચ કેટેગરી**.

### D. એડમિન લાઇવ ડેશબોર્ડ, ફિલ્ટર્સ અને રિપોર્ટ્સ
- **બેંક સ્ટેટમેન્ટ જેવું ડેટ ફિલ્ટર:** કોઈપણ તારીખથી તારીખ (દા.ત. ઘઉંની સીઝનના ૪૫ કે ૬૦ દિવસ) નાખીને આખો હિસાબ.
- **મશીન નામ મુજબ:** *પ્રીત*, *વિશાલ*, *સોનાલિકા* વગેરે દરેક હાર્વેસ્ટરનો અલગ આવક-ખર્ચ હિસાબ.
- **અન્ય ફિલ્ટર્સ:** પાક વાઇઝ, ગામ વાઇઝ, સ્ટાફ વાઇઝ અને ફક્ત બાકી પેમેન્ટ (`Pending`) નું અલગ લિસ્ટ + વન-ક્લિક **`Mark as Paid`**.
- **લાઇવ બેલેન્સ કાર્ડ (Cash Ledger):** ભીખુભાઈ, અમિતભાઈ અને દરેક સ્ટાફ પાસે કેટલી રોકડ પડી છે તેનું લાઇવ બેલેન્સ.
- **Excel / PDF Export:** સીઝનના અંતે `Harvestor Hisab.xlsx` જેવી જ એક્સેલ ફાઈલ અને PDF ડાઉનલોડ.

### E. વધારાના સ્માર્ટ ફીચર્સ
1. **ઓફલાઇન મોડ (Offline Sync):** ખેતરમાં નેટવર્ક ન હોય તો પણ એન્ટ્રી થશે અને નેટવર્ક આવતાં જ ઓટોમેટિક સિંક થશે.
2. **વોટ્સએપ બિલ અને રિમાઇન્ડર:** કામ પૂરું થતાં જ ૧-ક્લિકમાં ખેડૂતને વોટ્સએપ બિલ / બાકી ઉઘરાણી મેસેજ.
3. **બિલ / મીટરનો ફોટો અપલોડ:** ડીઝલ પર્ચી કે હાર્વેસ્ટર મીટરનો ફોટો.
4. **મશીન મેઇન્ટેનન્સ અને સર્વિસ ટ્રેકર:** ઓઇલ, બેરિંગ/બેલ્ટ, ઇન્સ્યોરન્સ/RC બુક રિન્યુઅલ એલર્ટ.
5. **ડીઝલ એવરેજ (માઇલેજ) એનાલિસિસ:** મશીન મુજબ ડીઝલ વપરાશનો તુલનાત્મક ચાર્ટ.
6. **ડ્રાઈવર પગાર અને ઉપાડ (Advance) ખાતું:** સીઝન દરમિયાનનો ઉપાડ અને પગાર/કમિશન ગણતરી.

---

## 🌐 ૫. કંપની વેબસાઇટ પ્લાન (Pages & Changes)

### શું રાખવાનું છે (Pages):
1. **Home Page (`/`):** હાર્વેસ્ટર સ્લાઇડર (Hero Slider), Contact Us બટન, મુખ્ય Services નો સારાંશ, Gallery પ્રિવ્યૂ.
2. **Services Page (`/services`):** ઘઉં, રાયડો, સોયાબીન, મગ, તલ, ચોખા વગેરે પાકની કાપણી સેવાઓ.
3. **Gallery Page (`/gallery`):** ખેડૂતોના ખેતરમાં ચાલતા હાર્વેસ્ટરના **૧૫-૨૦ ફોટા**ની ગેલેરી (લાઇટબોક્સ વ્યૂ સાથે).
4. **About Us Page (`/about`):** કંપની, મશીન ફ્લીટ અને અનુભવી ટીમની માહિતી.
5. **Contact Page (`/contact`):** કોલ બટન, લોકેશન અને **સીધો WhatsApp પર મેસેજ જાય તેવું Contact Form**.
6. **ERP Web Portal (`/login`, `/forgot-password`, `/dashboard`):** Super Admin અને Admin માટે વેબ પરથી હિસાબ/એપ્રૂવલ મેનેજ કરવા.

### શું કાઢવાનું છે:
- ❌ **Online Booking ફીચર:** અત્યારે વેબસાઇટ પર **Online Booking નથી રાખવું** (તે ભવિષ્યમાં જરૂર પડ્યે Phase 2 માં ઉમેરી શકાશે).

---

## 🗄️ ૬. અપડેટેડ ડેટાબેઝ સ્ટ્રક્ચર (PostgreSQL — Multi-Tenant)

- `companies`: `id`, `company_name`, `owner_name`, `phone`, `email`, `subscription_plan`, `is_active`, `created_at`
- `users`: `id`, `company_id`, `name`, `email`, `phone`, `password_hash`, `pin_hash`, `role` (`super_admin` / `admin` / `staff`), `can_view_all` (Boolean — Read-Only સિનિયર સ્ટાફ માટે), `assigned_machine_id`, `is_active`, `force_pin_reset`, `created_at`
- `password_resets`: `id`, `user_id`, `otp_code`, `expires_at`, `used`
- `drivers`: `id`, `company_id`, `name`, `phone`, `assigned_machine_id`, `is_active` *(એપ લોગિન વગરના ડ્રાઈવરનો ઉપાડ/પગાર ટ્રેક કરવા)*
- `farmers`: `id`, `company_id`, `name`, `phone`, `village`, `created_at` *(બુકિંગ પૂરું થયા પછી પણ WhatsApp માર્કેટિંગ માટે કાયમી સેવ)*
- `machines`, `crops`, `villages`, `expense_categories`: `company_id` સાથેના ડાયનેમિક માસ્ટર ટેબલ્સ
- `work_entries`: `company_id`, `date`, `farmer_id`, `farmer_name`, `farmer_phone`, `village`, `crop_id`, `vigha`, `rate`, `total_amount`, `paid_amount`, `pending_amount`, `machine_id`, `created_by_user_id`, `received_by_user_id`, `synced_at`
- `expenses`: `company_id`, `date`, `category_type` (`diesel` / `food` / `driver_advance` / `spare_parts` / `other`), `amount`, `machine_id`, `paid_by_user_id`, `driver_id`, `pump_name`, `liters`, `bill_number`, `receipt_photo_url`, `note`
- `entry_edit_requests`: `id`, `company_id`, `entry_type` (`work` / `expense`), `entry_id`, `requested_by_user_id`, `proposed_changes_json`, `reason`, `status` (`pending` / `approved` / `rejected`), `reviewed_by_user_id`, `reviewed_at`
- `transfers`: `company_id`, `from_user_id`, `to_user_id`, `amount`, `date`, `status` (`pending` / `approved` / `rejected`), `approved_by_user_id`, `approved_at`, `note`
- `bookings_tasks`: `company_id`, `farmer_id`, `farmer_name`, `phone`, `village`, `crop_id`, `approx_vigha`, `scheduled_date`, `assigned_machine_id`, `assigned_staff_id`, `status`
- `machine_maintenance`: `company_id`, `machine_id`, `service_type`, `hour_meter`, `next_due_hours`, `next_due_date`, `cost`, `note`
- `gallery_items`: `company_id`, `title`, `category`, `image_url`, `description`, `created_at`

---

## 🚀 ૭. ભવિષ્યનો પ્લાન (Phase 2 — અત્યારના બજેટ બહાર)

1. **GPS ડિવાઇસ ઇન્ટિગ્રેશન (API):** હાર્વેસ્ટરમાં લાગેલા GPS/Kisan ડિવાઇસને એપ સાથે જોડીને એન્જિન સ્ટાર્ટ/સ્ટોપ અને અંદાજિત વીઘા ઓટોમેટિક ટ્રેક કરવા તથા એન્ટ્રી માટે નોટિફિકેશન મોકલવું.
2. **કિટ અને SaaS વેચાણ:** આ એપ અને GPS કિટને *John Deere, New Holland, Preet* જેવા મેન્યુફેક્ચરર અને અન્ય હાર્વેસ્ટર માલિકોને ભાડે/ચાર્જ પર આપવી.
3. **Multi-Language & Web Booking:** હિન્દી અને ઇંગ્લિશ ભાષા (પંજાબ/બહારના રાજ્યો માટે) અને વેબસાઇટ પર Online Booking.

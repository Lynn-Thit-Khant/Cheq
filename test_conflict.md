# 🧪 Comprehensive Shift Conflict Testing Guide (`test_conflict.md`)

This guide covers all test scenarios for conflict validation across **Manual Add**, **Template Add**, **Edit Shift**, and **Smart Add (AI Batch)** in **Cheq**.

---

## 📑 Table of Contents
1. [Section 1: Manual Add & Template Add Conflicts](#section-1-manual-add--template-add-conflicts)
2. [Section 2: Edit Shift Mode Conflicts](#section-2-edit-shift-mode-conflicts)
3. [Section 3: Smart Add — Intra-Schedule Conflicts (Within Pasted Text)](#section-3-smart-add--intra-schedule-conflicts-within-pasted-text)
4. [Section 4: Smart Add — Database Conflicts (Pasted Text vs. DB)](#section-4-smart-add--database-conflicts-pasted-text-vs-db)
5. [Section 5: Multi-Conflict Batch Step-Through & Edge Cases](#section-5-multi-conflict-batch-step-through--edge-cases)

---

## Section 1: Manual Add & Template Add Conflicts

*Test single-shift entries created via **Add Shift** (`+`) or **Select Template**.*

### 🧪 Test 1.1: 100% Identical Duplicate Shift
* **Prerequisite**: You have an existing shift: `Aug 10, 09:00 – 17:00 at Cafe ($25.00/hr, 30m break)`.
* **Action**: Open **Add Shift**, enter the exact same details (`Aug 10, 09:00 – 17:00, Cafe, $25, 30m`), and tap **Add Shift**.
* **Expected Alert**:
  * **Title**: `Duplicate Shift Detected`
  * **Subtitle**: `An identical shift is already in your schedule.`
  * **Card**: Displays existing `Cafe (09:00 – 17:00)` shift with calculated income.
* **Test `[ Edit ]` Action**:
  * Tap **`[ Edit ]`** &rarr; Alert closes immediately with **zero delay**, form remains open with all typed inputs intact. Change date or hours.
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Button shows tactile spinner `"Replacing"`, modal closes, preserves 1 clean shift on Aug 10 (no doubled earnings).

---

### 🧪 Test 1.2: Rate / Break Update on Same Shift Slot
* **Prerequisite**: Existing shift: `Aug 10, 09:00 – 17:00 at Cafe ($20.00/hr, 30m break)`.
* **Action**: Open **Add Shift**, enter `Aug 10, 09:00 – 17:00 at Cafe`, but set rate to `$25.00/hr` or break to `45m`, and tap **Add Shift**.
* **Expected Alert**:
  * **Title**: `Shift Already Exists`
  * **Subtitle**: `A shift for these hours already exists with a different rate or break.`
* **Test `[ Edit ]` Action**:
  * Tap **`[ Edit ]`** &rarr; Alert dismisses, form stays open to adjust values.
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Existing DB shift updates rate to `$25.00` and break to `45m`.

---

### 🧪 Test 1.3: Double Booking (Different Workplace, Same Hours)
* **Prerequisite**: Existing shift: `Aug 10, 09:00 – 17:00 at Cafe`.
* **Action**: Open **Add Shift**, enter `Aug 10, 09:00 – 17:00 at Republic Bar`, and tap **Add Shift**.
* **Expected Alert**:
  * **Title**: `Time Slot Already Taken`
  * **Subtitle**: `You already have a shift at Cafe for these hours.`
* **Test `[ Edit ]` Action**:
  * Tap **`[ Edit ]`** &rarr; Alert dismisses, form stays open to change workplace name or shift times.
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Deletes old `Cafe` shift and creates new `Republic Bar` shift.

---

### 🧪 Test 1.4: Partial Time Overlap
* **Prerequisite**: Existing shift: `Aug 10, 09:00 – 17:00 at Cafe`.
* **Action**: Open **Add Shift**, enter `Aug 10, 16:00 – 23:00 at Republic Bar` (1 hr overlap: 16:00–17:00), and tap **Add Shift**.
* **Expected Alert**:
  * **Title**: `Time Overlap Detected`
  * **Subtitle**: `This shift overlaps with your Cafe shift (9:00 AM – 5:00 PM).` *(Formatted per your 12h/24h setting)*
* **Test `[ Edit ]` Action**:
  * Tap **`[ Edit ]`** &rarr; Alert dismisses, form stays open so you can trim start time to `17:00` (5:00 PM).
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Deletes old `Cafe` shift and logs `Republic Bar` (16:00 – 23:00).

---

## Section 2: Edit Shift Mode Conflicts

*Test editing an existing shift (Shift A) into the slot of another shift (Shift B).*

### 🧪 Test 2.1: Editing to Duplicate Another Shift
* **Prerequisite**: You have 2 shifts:
  * Shift A: `Aug 11, 10:00 – 18:00 at Bar`
  * Shift B: `Aug 10, 09:00 – 17:00 at Cafe`
* **Action**: Tap Shift A &rarr; tap **Edit** &rarr; change its date to `Aug 10` and hours to `09:00 – 17:00 at Cafe` &rarr; tap **Save**.
* **Expected Alert**:
  * **Title**: `Duplicate Shift Detected`
  * **Subtitle**: `An identical shift is already in your schedule.`
* **Test `[ Edit ]` Action**:
  * Tap **`[ Edit ]`** &rarr; Alert dismisses, Edit modal stays open with your edited inputs.
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Deletes Shift B, saves updates onto Shift A, leaving 1 clean record.

---

### 🧪 Test 2.2: Self-Exclusion Sanity Check (No False Conflict)
* **Action**: Open Shift A (`Aug 11, 10:00 – 18:00 at Bar`) &rarr; tap **Edit** &rarr; change only hourly rate from `$20` to `$22` &rarr; tap **Save**.
* **Expected Result**: Saves immediately with **no conflict modal** (current shift is properly self-excluded).

---

## Section 3: Smart Add — Intra-Schedule Conflicts (Within Pasted Text)

*Test pasting multi-line rosters where lines inside the text collide with each other. The conflict modal displays **both colliding shifts inside a single unified card with a sleek row separator** (matching the Home page list view), with `Shift 1` and `Shift 2` micro-badge pills so you instantly know which line in the text is which.*

### 🧪 Test 3.1: Exact Duplicate in Pasted Text
* **Action**: Go to **Smart Add** &rarr; **Paste Schedule** &rarr; paste:
  ```text
  Mon Aug 10 9am-5pm Cafe $25
  Mon Aug 10 9am-5pm Cafe $25
  ```
  Tap **Extract Shifts** &rarr; on the review screen, tap **Save All (2)**.
* **Expected Alert**:
  * **Title**: `Duplicate Shift Detected`
  * **Subtitle**: `Duplicate entries found in your pasted text for this day.`
  * **Card (Single Container with Separator & Pills)**:
    1. **Top Row**: `Cafe [Shift 1]` (`9:00 AM – 5:00 PM · $200.00`).
    2. **Row Separator**: Subtle `1px` divider line.
    3. **Bottom Row**: `Cafe [Shift 2]` (`9:00 AM – 5:00 PM · $200.00`).
* **Test `[ Edit ]` Action**:
  * Tap **`[ Edit ]`** &rarr; Alert closes immediately, returns to review screen, and **auto-expands Shift #2** in the accordion with an active focus ring.
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Drops duplicate Shift #1 and saves Shift #2 (1 clean shift saved to DB).

---

### 🧪 Test 3.2: Rate / Break Difference in Pasted Text
* **Action**: Paste:
  ```text
  Mon Aug 10 9am-5pm Cafe $20
  Mon Aug 10 9am-5pm Cafe $25
  ```
  Tap **Extract Shifts** &rarr; tap **Save All (2)**.
* **Expected Alert**:
  * **Title**: `Shift Already Exists`
  * **Subtitle**: `Matching hours with different pay rates found in your pasted text.`
  * **Card (Single Container with Separator & Pills)**:
    1. **Top Row**: `Cafe [Shift 1]` (`9:00 AM – 5:00 PM · $20/hr · $160.00`).
    2. **Bottom Row**: `Cafe [Shift 2]` (`9:00 AM – 5:00 PM · $25/hr · $200.00`).
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Drops Shift #1 ($20/hr) and saves Shift #2 ($25/hr rate).

---

### 🧪 Test 3.3: Double Booking in Pasted Text
* **Action**: Paste:
  ```text
  Mon Aug 10 9am-5pm Cafe $25
  Mon Aug 10 9am-5pm Republic Bar $25
  ```
  Tap **Extract Shifts** &rarr; tap **Save All (2)**.
* **Expected Alert**:
  * **Title**: `Time Slot Already Taken`
  * **Subtitle**: `Conflicting workplaces scheduled for the same time slot in your pasted text.`
  * **Card (Single Container with Separator & Pills)**:
    1. **Top Row**: `Cafe [Shift 1]` (`9:00 AM – 5:00 PM · $200.00`).
    2. **Bottom Row**: `Republic Bar [Shift 2]` (`9:00 AM – 5:00 PM · $200.00`).
* **Test `[ Edit ]` Action**:
  * Tap **`[ Edit ]`** &rarr; Alert closes, **auto-expands Shift #2 (Republic Bar)** in the accordion so you can change hours.
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Discards Cafe (Shift #1) and saves Republic Bar (Shift #2).

---

### 🧪 Test 3.4: Partial Time Overlap in Pasted Text
* **Action**: Paste:
  ```text
  Mon Aug 10 9am-5pm Cafe $25
  Mon Aug 10 4pm-10pm Republic Bar $25
  ```
  Tap **Extract Shifts** &rarr; tap **Save All (2)**.
* **Expected Alert**:
  * **Title**: `Time Overlap Detected`
  * **Subtitle**: `Overlapping shifts found on this date in your pasted text.`
  * **Card (Single Container with Separator & Pills)**:
    1. **Top Row**: `Cafe [Shift 1]` (`9:00 AM – 5:00 PM · $200.00`).
    2. **Bottom Row**: `Republic Bar [Shift 2]` (`4:00 PM – 10:00 PM · $150.00`).
* **Test `[ Edit ]` Action**:
  * Tap **`[ Edit ]`** &rarr; Auto-expands Shift #2 (Republic Bar) so you can trim start time to `5:00 PM`.
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Discards Cafe (Shift #1) and saves Republic Bar (Shift #2).

---

### 🧪 Test 3.5: All-in-One Date Conflict Sheet (3 or 4 Overlapping Shifts in Pasted Text)
* **Scenario**: Testing when 3 or more shifts on the same day conflict in your pasted text. Instead of multiple pairwise popups ($1 \text{ vs } 2 \rightarrow 2 \text{ vs } 3$), **exactly ONE unified resolution sheet** appears for the entire day.
* **Action**: Go to **Smart Add** &rarr; **Paste Schedule** &rarr; paste:
  ```text
  Mon Aug 10 9am-5pm Cafe $25
  Mon Aug 10 4pm-10pm Republic Bar $25
  Mon Aug 10 3pm-11pm Ginger $25
  ```
  Tap **Extract Shifts** &rarr; on the review screen, tap **Save All (3)**.
* **Expected All-in-One Resolution Sheet**:
  * **Title**: `Multiple Shifts Overlap`
  * **Subtitle**: `3 overlapping shifts found on this date in your pasted text.`
  * **Card (Single Unified List with Pills & Radio Selectors)**:
    1. **Row 1**: `Cafe [Shift 1]` (`9:00 AM – 5:00 PM · $200.00`) · Radio Selector
    2. **Row 2**: `Republic Bar [Shift 2]` (`4:00 PM – 10:00 PM · $150.00`) · Radio Selector
    3. **Row 3**: `Ginger [Shift 3]` (`3:00 PM – 11:00 PM · $200.00`) · **[● Selected by default]**
  * **Buttons**:
    * **Left**: `[ Edit ]` &rarr; Closes modal and auto-expands the offending group in the accordion for manual editing.
    * **Right**: `[ Keep Selected ]` &rarr; Keeps the selected shift (`Ginger`), drops colliding shifts (`Cafe`, `Republic Bar`), and cleanly commits to the calendar.
* **Final Result**:
  * **Zero modal loops**: Exactly 1 popup resolves the whole day in 1 tap.
  * Calendar saves **1 clean shift**: `Ginger (3:00 PM – 11:00 PM) · $200.00`.

---

## Section 4: Smart Add — Database Conflicts (Pasted Text vs. DB)

*Test pasting text that collides with shifts already saved in Supabase.*

### 🧪 Test 4.1: Pasted Shift vs. DB Exact Duplicate
* **Prerequisite**: Shift already saved in DB: `Aug 12, 09:00 – 17:00 at Cafe`.
* **Action**: Paste `Wed Aug 12 9am-5pm Cafe` &rarr; tap **Save All**.
* **Expected Alert**:
  * **Title**: `Duplicate Shift Detected`
  * **Subtitle**: `An identical shift is already in your schedule.`
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Skips duplicate write; cleanly preserves existing DB shift.

---

### 🧪 Test 4.2: Pasted Shift vs. DB Rate Update
* **Prerequisite**: DB shift: `Aug 12, 09:00 – 17:00 at Cafe ($20/hr)`.
* **Action**: Paste `Wed Aug 12 9am-5pm Cafe $25` &rarr; tap **Save All**.
* **Expected Alert**:
  * **Title**: `Shift Already Exists`
  * **Subtitle**: `A shift for these hours already exists with a different rate or break.`
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Updates DB shift's hourly rate from $20 to $25.

---

### 🧪 Test 4.3: Pasted Shift vs. DB Double Booking
* **Prerequisite**: DB shift: `Aug 12, 09:00 – 17:00 at Cafe`.
* **Action**: Paste `Wed Aug 12 9am-5pm Republic Bar` &rarr; tap **Save All**.
* **Expected Alert**:
  * **Title**: `Time Slot Already Taken`
  * **Subtitle**: `You already have a shift at Cafe for these hours.`
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Deletes old `Cafe` DB shift and creates `Republic Bar`.

---

### 🧪 Test 4.4: Pasted Shift vs. DB Partial Overlap
* **Prerequisite**: DB shift: `Aug 12, 09:00 – 17:00 at Cafe`.
* **Action**: Paste `Wed Aug 12 4pm-11pm Republic Bar` &rarr; tap **Save All**.
* **Expected Alert**:
  * **Title**: `Time Overlap Detected`
  * **Subtitle**: `This shift overlaps with your Cafe shift (9:00 AM – 5:00 PM).`
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Deletes old `Cafe` shift and logs `Republic Bar` (16:00 – 23:00).

---

### 🧪 Test 4.5: Pasted Shift 1-to-Many Collision
* **Prerequisite**: You have 2 split shifts on Aug 12:
  * Shift 1: `Aug 12, 09:00 – 13:00 at Cafe`
  * Shift 2: `Aug 12, 16:00 – 19:00 at Cafe`
* **Action**: Paste `Wed Aug 12 8am-8pm Cafe Double Shift` &rarr; tap **Save All**.
* **Expected Alert**:
  * **Title**: `Multiple Shifts Overlap`
  * **Subtitle**: `This shift overlaps with multiple shifts in your schedule.`
  * **Cards**: Displays stacked list of **both** split shifts being replaced.
* **Test `[ Replace ]` Action**:
  * Tap **`[ Replace ]`** &rarr; Deletes **both** split shifts in DB and inserts the single full-day shift.

---

## Section 5: Multi-Conflict Batch Step-Through & Edge Cases

*Test complex batches with multiple conflicts chaining together.*

### 🧪 Test 5.1: Multi-Conflict Batch Step-Through (Item 1 &rarr; Item 2 &rarr; Atomic Commit)
* **Prerequisite**: DB has `Aug 10, 9am-5pm Cafe` and `Aug 11, 9am-5pm Bar`.
* **Action**: Paste a batch with 3 shifts:
  ```text
  Aug 10 9am-5pm Cafe $25 (Conflict 1: Rate Update vs DB)
  Aug 11 9am-5pm Republic Bar $25 (Conflict 2: Double Booking vs DB)
  Aug 12 9am-5pm Clean Shift $25 (Non-conflicting shift)
  ```
  Tap **Extract Shifts** &rarr; tap **Save All (3)**.
* **Expected Sequence**:
  1. **Modal 1 pops up**: `Shift Already Exists` (Aug 10 Cafe Rate Update).
     * Tap **`[ Replace ]`** &rarr; Modal 1 transitions immediately into Modal 2!
  2. **Modal 2 pops up**: `Time Slot Already Taken` (Aug 11 Republic Bar Double Booking).
     * Tap **`[ Replace ]`** &rarr; Modal closes.
  3. **Atomic Batch Commit**:
     * Aug 10 Cafe rate updates to $25.
     * Aug 11 old Bar shift deletes, Republic Bar is created.
     * Aug 12 Clean Shift is inserted.
     * Home calendar displays all 3 updated days with correct total earnings.

---

### 🧪 Test 5.2: Mistake Recovery (`[ Edit ]` on Conflict 1, Fix & Re-Save)
* **Action**: Using the same batch from Test 5.1, when Modal 1 (`Aug 10 Cafe`) appears, tap **`[ Edit ]`**.
* **Expected Result**:
  * Alert dismisses.
  * You remain on `Review Shifts` screen.
  * Aug 10 accordion row is auto-expanded with a blue focus ring.
  * Tweak the hours &rarr; tap **Save All** &rarr; fresh validation runs cleanly from scratch with zero lingering errors.

---

### 🧪 Test 5.3: Accordion Row Deletion (Red Trash Button)
* **Action**: In `Review Shifts` screen, tap the red **Delete** button on a row.
* **Expected Result**: Row deletes immediately with smooth layout transition. Remaining shifts re-index cleanly.

---

### 🧪 Test 5.4: Zero Shifts Remaining Fallback
* **Action**: In `Review Shifts` screen with 1 shift, tap the red **Delete** button.
* **Expected Result**: When `extractedShifts` reaches 0, the modal smoothly returns to `smart-add-paste` mode so you can paste a new roster.

---

## ✅ Quality Checklist Summary

| Feature | Verified |
| :--- | :---: |
| Single-shift Manual Add conflicts (Exact dup, Rate update, Double booking, Overlap) | ✅ |
| Template Add conflicts | ✅ |
| Edit Shift mode conflict protection (`excludeShiftId`) | ✅ |
| Intra-schedule conflicts (within pasted text) | ✅ |
| Database conflicts (pasted text vs. Supabase DB) | ✅ |
| Cross-day overnight 48h epoch collision detection | ✅ |
| Multi-shift (1-to-many) collision replacement | ✅ |
| Step-through batch conflict queue with atomic commit | ✅ |
| `[ Edit ]` instant dismiss + accordion row focus recovery | ✅ |
| Zero-shift deletion fallback to paste box | ✅ |

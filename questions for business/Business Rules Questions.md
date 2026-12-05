# Business Rules Questions — Suki Produce System

Please answer in any format (short answers are fine; "not sure yet" is okay).
⭐ = needed before we can build the core system.

## A. Weighing and Billing
1. ⭐ If a suki orders 2 kg but we pack 1.8 kg, do they pay for the **ordered** weight or the **actual** weight?
   - Answer:
2. ⭐ Is the bill fixed when the order is placed, or recalculated after packing?
   - Answer:
3. Which items are sold by **bundle (tali)** or **piece** instead of kg? Does any item need both?
   - Answer:

## B. Shortages and Substitutions
4. ⭐ If supply is less than total ordered, who gets shorted? (first come first served / protect big orders / split evenly / owner decides each time)
   - Answer:
5. How is the suki told about a shortage or substitution? Should the system record it on the order line (e.g. "reduced from 2 kg to 1 kg")?
   - Answer:
6. Should the system **block** an order that exceeds remaining stock, or only **warn** staff?
   - Answer:

## C. Pahabol and Order Changes
7. ⭐ What exactly is a *pahabol*? (a late add-on to an existing order / a late separate order / both) Does it need its own tracking code?
   - Answer:
8. After the Saturday 4:00 PM cut-off, who can edit or cancel an order, and until when?
   - Answer:

## D. Payments
9. ⭐ How do suki pay? (cash on delivery / GCash / bank transfer) Do we record **paid / unpaid / partial** per order?
   - Answer:
10. Can a suki carry an unpaid balance into next week? Should the system show it?
    - Answer:
11. Is there a delivery fee or a minimum order amount?
    - Answer:

## E. Costs, Profit and Waste
12. Do we want to record **wastage** (spoiled or unsold produce) so net profit is realistic?
    - Answer:
13. Is supplier cost per kg, per bundle, or a lump sum per delivery? How should it count toward profit if we bought more than we sold?
    - Answer:
14. When prices change, should past weeks keep their old prices? (recommended: yes)
    - Answer:

## F. Weekly Cycle
15. Who opens and closes a week? Can an admin still edit a closed week?
    - Answer:
16. What happens to leftover stock at week end? (written off / carried over / sold later)
    - Answer:
17. Should the Friday poster be generated automatically from the Thursday supply data, or edited manually first?
    - Answer:

## G. Public Tracker and Privacy
18. Staff have 6 milestones (including "Pahabol"); the public page shows 5 steps. Should "Pahabol" be hidden from the public view?
    - Answer:
19. Is it okay if anyone who has the order code can see the itemized bill? (We suggest adding random characters, e.g. SUKI-482-K7.)
    - Answer:

## H. Users and Roles
20. ⭐ How many people will use the system, and what can each do? (e.g. owner = everything; encoder = new orders only; packer = update milestones only)
    - Answer:
21. Do we keep both the "Analytics & Sales Records" page and the "Order & Bill Summary" page, or merge into one admin-only page?
    - Answer:

## I. Records
22. Do you need to look up or export old records (customer history, monthly summary for taxes)?
    - Answer:

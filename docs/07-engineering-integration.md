## 9. Engineering ticket integration (DECIDED)

Goal: minimal impact on engineering. When Product links an engineering ticket to a Product Gap (status COMMITTED):
- Create the issue link (works on any issue type).
- Post **one** summary comment from a service account and **edit it in place** on change; never add new comments. Optionally set one label such as `customer-demand`.
- No new fields, issue types, workflows or screens on any engineering project.
- Content: aggregates only, no customer names or per-deal ARR.

Template:
```
Customer demand (synced from Product Gap PG-123, updated <date>)
Weighted revenue: <total> (pipeline <x>, installed base <y>, lost <z>)
<n> opportunities across <m> accounts, <k> flagship
Score <s>, effort <size> (set by <AI|Product>)
Strategic theme: <theme>
Details: PG-123
```
Update on meaningful change and at most once a day. If the link is removed, mark the comment "link removed" and do not delete it. If one engineering ticket links to several Product Gaps, sum across them and count each opportunity once. Product and GTM see full detail (customers, opportunities) on the Product Gap. Engineers' Jira permissions on the Product Gap are OPEN.


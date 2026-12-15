# BorrowHub HTTP API

Use http://localhost:5000/api for the normal app or http://127.0.0.1:5001/api for the [seeded demo](README.md). Paths below are relative to that base. Use JSON with Content-Type application/json. All routes except health, registration and login require this header.

    Authorization: Bearer <token>

IDs are 24-character MongoDB ObjectId strings. Replace :id and :offerId with actual IDs. Do not send bodies for GET or DELETE. For actions without fields, omit the body. Dates are UTC YYYY-MM-DD. Replace example dates with current or future dates. The due date is exclusive at 00:00 UTC.

Success responses contain success=true and the keys shown below. Creation returns 201 for registration, items, borrowing requests, wanted posts and reviews. Other successes return 200. Invalid input returns 400, missing or expired authentication 401, forbidden actions 403, missing records 404, conflicts 409 and throttling 429. Error example follows.

    {"success":false,"message":"Invalid invitation"}

## Authentication

| Method and path | Input | Response keys |
| --- | --- | --- |
| GET /health | None | message |
| POST /auth/register | name, email, password, inviteCode, optional department and academicYear (1–8) | token, user |
| POST /auth/login | email, password | token, user |
| GET /auth/me | None | user |

Passwords require at least 8 characters and at most 72 UTF-8 bytes. Email is normalized. Failed login and registration attempts share a limit of 20 per IP per 15 minutes. Registration and login examples follow.

    {"name":"Meera Rao","email":"meera@borrowhub.test","password":"ExampleOnly!29","inviteCode":"PUNE-DEMO","department":"ECE","academicYear":2}
    {"email":"aarav@borrowhub.test","password":"CampusDemo!2026"}

Example response shape, with fields abbreviated for readability.

    {"success":true,"token":"<JWT>","user":{"_id":"<id>","name":"Aarav Shah","role":"user","communityId":"<id>"}}

## Listings

| Method and path | Input | Response keys |
| --- | --- | --- |
| POST /items | Listing below | item |
| GET /items | Filters below | items, total, page, pages, limit |
| GET /items/mine | Same filters for owned items | items, total, page, pages, limit |
| GET /items/:id | None | item |
| PATCH /items/:id | At least one editable listing field | item |
| PATCH /items/:id/availability | {"status":"paused"} or {"status":"available"} | item |
| DELETE /items/:id | None | success |

    {"title":"Scientific calculator","description":"Includes protective cover","category":"Calculators","condition":"Good","pickupLocation":"Central Library","maxBorrowDays":7}

Optional imageUrl accepts HTTP or HTTPS. maxBorrowDays defaults to 7 and allows 1–365. Categories are Books, Calculators, Sports, Electronics, Tools, Project Components and Others. Conditions are New, Like New, Good, Fair and Poor. Owners can edit, pause or soft-delete available and paused items. Pausing or deleting rejects pending requests. Reserved and borrowed items are locked.

    GET /items?search=calculator&category=Calculators&condition=Good&status=available&pickupLocation=Library&sort=newest&page=1&limit=12

Search matches literal text in title or description. Location supports partial matches. Sort by newest, oldest or title. Page starts at 1, default size is 12 and maximum size is 50.

## Borrowing

| Method and path | Actor and input | Response keys |
| --- | --- | --- |
| POST /borrow | Borrower sends item ID, startDate, dueDate and optional message | request |
| GET /borrow/incoming | Lender | requests |
| GET /borrow/outgoing | Borrower | requests |
| GET /borrow/active | Either participant, approved or in hand | requests |
| GET /borrow/history | Either participant, returned, cancelled or rejected | requests |
| GET /borrow/reminders | Signed-in borrower only, borrowed and return_requested items due within 24 hours or overdue | reminders, policy |
| GET /borrow/:id | Either participant | request |
| PATCH /borrow/:id/approve | Lender, pending only | request |
| PATCH /borrow/:id/reject | Lender, pending only | request |
| PATCH /borrow/:id/cancel | Borrower, pending or approved | request |
| POST /borrow/:id/pickup-otp | Borrower during approved pickup window | otp, expiresAt |
| PATCH /borrow/:id/confirm-pickup | Lender sends {"otp":"123456"} | request |
| PATCH /borrow/:id/request-return | Borrower after pickup | request |
| PATCH /borrow/:id/confirm-return | Lender after return request | request |

    {"item":"<itemId>","startDate":"2027-01-10","dueDate":"2027-01-12","message":"Needed for lab work"}

Use request._id for subsequent actions. The same user cannot submit two pending requests for one item. Approval reserves the item immediately and rejects other pending requests. The borrower shows the six-digit code at handover. It lasts five minutes and allows five attempts. Regeneration requires expiry. A successful pickup changes the item to borrowed. Return confirmation releases it. Check request.overdue for late physical returns.

Borrowing responses include dailyRate and lateFee in INR. The server counts each started 24-hour period strictly after dueDate (00:00 UTC or 05:30 IST for date-only requests). The borrower requesting a return does not stop accrual. Lender confirmation stores finalLateFee and removes the reminder. GET /borrow/reminders returns entries with id, title, status, dueDate, overdue and lateFee, plus policy.dailyRate, policy.reminderHours and policy.currency. No payment is processed.

## Profile and dashboard

| Method and path | Input | Response keys |
| --- | --- | --- |
| GET /users/me | None | user |
| PATCH /users/me | Any of name, bio, profileImage URL, department, academicYear | user |
| GET /users/:id | Community member ID | user without private email or password |
| GET /dashboard | None | Counts and arrays below |

    {"bio":"Happy to share books","academicYear":3}

Dashboard returns totalListings, availableItems, borrowedItems, lentItems, pendingIncoming, pendingOutgoing, overdueItems, completedTransactions, upcomingDeadlines (up to 5) and recentActivity (up to 10). Counts reflect the authenticated user's records.

## Wanted board

| Method and path | Input | Response keys |
| --- | --- | --- |
| POST /wanted | Example below, description and urgency optional | wanted |
| GET /wanted | Open, unexpired community requests | requests |
| GET /wanted/mine | Own unexpired posts | requests |
| POST /wanted/:id/offers | {"item":"<ownedItemId>"} | wanted |
| PATCH /wanted/:id/offers/:offerId/accept | Requester selects an offer | wanted including borrowRequest |
| PATCH /wanted/:id/close | Requester closes open post | wanted |

    {"title":"Need a calculator","urgency":"urgent","startDate":"2027-01-10","dueDate":"2027-01-12","expiresAt":"2027-01-10T12:00:00Z"}

Urgency is normal or urgent. Expiry must be in the future and no later than dueDate. Use wanted.offers[i]._id as offerId. Acceptance creates an approved transaction and reserves the offered item in one transaction.

## Reviews

| Method and path | Input | Response keys |
| --- | --- | --- |
| POST /reviews | Returned borrowRequest ID, integer rating 1–5, optional comment | review |
| GET /reviews/user/:id | Community member ID | reviews, count, averageRating |

    {"borrowRequest":"<requestId>","rating":5,"comment":"Returned on time"}

Each participant can review the other once. The API chooses the recipient. averageRating is null until a user receives a review.

## Frontend integration

Set CLIENT_ORIGIN to the exact browser origin and restart the backend. Use the same API base for login and authenticated calls. Keep the token in application memory and prompt for login again on 401. Example with browser fetch follows.

    const response = await fetch(baseURL + '/items?status=available', {
      headers: { Authorization: 'Bearer ' + token }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    console.log(data.items);

Never put MONGODB_URI or JWT_SECRET in frontend configuration.

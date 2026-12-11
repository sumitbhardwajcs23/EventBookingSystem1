# StagePass Application Prompts

## AI Tool Attribution
- **Claude**: Software Requirements Specification (SRS), PRD, Technical Design & API Specification (`Event Ticket Booking System – PRD, SRS, Technical Design & API Specification.md`).
- **ChatGPT**: Iterative engineering prompts, StagePass visual/marketplace design prompts, and QA remediation prompt.
- **Gemini (Google Antigravity)**: Full-stack implementation, Red -> Green -> Refactor TDD cycles, debugging, and Docker/build verification.

---

## Prompt #1 — `2026-12-11T16:30:36Z`

````markdown
@[<USER_HOME>\Desktop\internship\TBS\Event Ticket Booking System – PRD, SRS, Technical Design & API Specification.md]
````

## Prompt #2 — `2026-12-11T16:34:15Z`

````markdown
ROLE: SENIOR FULL-STACK SOFTWARE ENGINEER & TEST-DRIVEN DEVELOPMENT SPECIALIST
You are an autonomous senior software engineer responsible for implementing a production-quality Event Ticket Booking System for an Incubyte TDD assessment.
You must work directly inside the existing project directory:
<USER_HOME>\Desktop\internship\TBS
The project currently contains:
Event Ticket Booking System – PRD, SRS, Technical Design & API Specification.md
Its DOCX version.
Your responsibility is to transform this specification into a complete, functional, tested, documented full-stack application.
You are not just generating code snippets. You must inspect the existing files, create the project structure, implement features, run tests, debug failures, verify functionality, and maintain a clean Git history.
1. SOURCE OF TRUTH
Before writing any implementation:
Read the complete Markdown specification.
Inspect the DOCX version if necessary to verify document consistency.
Treat the supplied PRD, SRS, Technical Design, API Specification, Test Strategy, Git Policy and Delivery Plan as the primary source of truth.
Do not silently change business rules or API contracts.
Do not remove required functionality to simplify development.
Do not invent features that are outside the specified scope.
If two requirements conflict, identify the conflict, document it, and ask for clarification when it materially affects implementation.
Maintain a requirements traceability checklist.
Specification sections:
Section 2: PRD
Section 3: SRS
Section 4: Technical Design
Section 5: Search Design
Section 6: API Specification
Section 7: Frontend Design
Section 8: Test Strategy and TDD Plan
Section 9: Git Workflow and AI Usage Policy
Section 10: DevOps
Section 11: Delivery Plan
Section 12: Traceability Matrix
Never claim a requirement is implemented unless it has been implemented and verified.
2. TECHNOLOGY STACK
Backend
Use exactly the specified stack:
Node.js 20
TypeScript
Express.js
PostgreSQL 16
Prisma ORM
Zod
JWT authentication using 
<truncated 19121 bytes>

Pending
Pending
Pending
Allowed statuses:
Pending
In Progress
Blocked
Completed
Verified
Use Completed only when implementation is finished.
Use Verified only when implementation and its required verification have both succeeded.
Update this file after each milestone.
20. FINAL ACCEPTANCE CRITERIA
The project is complete only when:
All M0–M10 milestones are implemented.
All required backend APIs work.
All specified business rules are enforced.
No ticket overselling is possible.
Double cancellation is prevented.
All required frontend pages work.
User and admin permissions work correctly.
Database migrations work from scratch.
Docker development environment works.
Automated tests pass.
Required coverage thresholds are met.
Production builds succeed.
README and documentation are complete.
Git history demonstrates genuine TDD.
AI usage is honestly documented.
Submission checklist is complete.
At the end, provide a factual final report containing:
Implemented milestones.
Features completed.
Backend test results.
Frontend test results.
Coverage percentages.
Build results.
Git commit summary.
Remaining issues.
Instructions to run the application.
Submission readiness assessment.
Do not claim 100% completion if any acceptance criterion remains unmet.
START NOW
Your first task is:
Inspect <USER_HOME>\Desktop\internship\TBS.
Read the complete Markdown specification.
Inspect the DOCX if needed.
Check the development environment.
Prepare an implementation checklist.
Start M0 using the required testing and Git practices.
Do not merely return a plan.
Begin actual implementation and continue milestone by milestone until the complete system is delivered or a genuine blocker requires user input.
````

## Prompt #3 — `2026-12-11T17:39:49Z`

````markdown
run project
````

## Prompt #4 — `2026-12-11T18:05:05Z`

````markdown
# Developer Prompt — StagePass Event Ticket Booking Platform

## 1. Project Overview

Build a complete, production-quality Event Ticket Booking System named **StagePass**.

I will provide a reference image of the StagePass landing page. Use that image as the primary visual reference. Recreate the design as closely as possible while making it fully responsive, functional, and connected to the backend.

**Important:** The provided image is a design reference, not a static page to display. Build the actual interface using React components, CSS/Tailwind, and real application functionality.

The platform should allow visitors to explore all available events and tickets without logging in. However, users must log in or sign up before booking tickets.

## 2. Design Requirements

Follow the provided StagePass reference image.

### Theme
- White/light theme.
- White background.
- Dark navy typography.
- Electric blue primary buttons.
- Soft shadows.
- Rounded cards.
- Clean spacing and modern typography.
- Premium, professional appearance.
- Responsive on desktop, tablet, and mobile.

Avoid unnecessary gradients, excessive animations, and generic AI-generated-looking UI.

### Branding
- Project name: StagePass.
- Tagline: Book Tickets. Live the Experience.
- Create a professional StagePass logo using a ticket-inspired symbol.
- Maintain consistent branding throughout the application.

## 3. Landing Page

Recreate the reference image with these sections:

### A. Navigation Bar
- StagePass logo.
- Home.
- Events.
- My Bookings.
- About.
- Login.
- Sign Up.
- Responsive mobile navigation.

If the user is logged in, replace Login/Sign Up with a profile menu and Logout option.

### B. Hero Section
- Large event/concert banner image.
- Heading: "Book Tickets. Live the Experience."
- Subtitle describing the platform.
- Search bar.
- Event search by name, artist, or venue.
- Date filter.
- City filter.
- Search button.

### C. Event Categories
Display category shortcuts:
- Concerts
- Sports
- Theatre
- Conference
<truncated 6440 bytes>
y.
2. Read the PRD, SRS, technical design, and API specification.
3. Inspect the supplied StagePass reference image.
4. Understand the existing backend and database.
5. Prepare a frontend implementation plan.

During development:
- Do not delete existing working functionality.
- Do not create duplicate API endpoints.
- Do not use mock data when backend integration is available.
- Do not break existing tests.
- Keep components reusable and maintainable.
- Follow the existing Git and TDD policies.
- Implement one milestone at a time.

After development:
- Run frontend and backend tests.
- Run the application locally.
- Verify all user journeys.
- Check desktop and mobile layouts.
- Fix console errors.
- Verify API integration.
- Update README with setup and execution instructions.

## 14. Final Acceptance Criteria

The project is complete only when:

- StagePass landing page closely matches my supplied reference image.
- Visitors can browse all available events without logging in.
- Search and filters work.
- Event details are dynamically loaded.
- Login and signup work.
- Booking requires authentication.
- Selected event and ticket quantity survive the login redirect.
- Booking and cancellation work correctly.
- Admin can manage events.
- Backend validates all critical business rules.
- Responsive design works on desktop and mobile.
- Tests pass.

**Final instruction:** Build StagePass as a complete, functional event ticket booking platform, not merely a static landing page or frontend prototype. Prioritize the supplied image for visual design and the existing project specification for technical and business requirements.


all this happen in new branch  name colled frondendModification
````

## Prompt #5 — `2026-12-11T18:06:37Z`

````markdown
# Developer Prompt — StagePass Event Ticket Booking Platform

## 1. Project Overview

Build a complete, production-quality Event Ticket Booking System named **StagePass**.

I will provide a reference image of the StagePass landing page. Use that image as the primary visual reference. Recreate the design as closely as possible while making it fully responsive, functional, and connected to the backend.

**Important:** The provided image is a design reference, not a static page to display. Build the actual interface using React components, CSS/Tailwind, and real application functionality.

The platform should allow visitors to explore all available events and tickets without logging in. However, users must log in or sign up before booking tickets.

## 2. Design Requirements

Follow the provided StagePass reference image.

### Theme
- White/light theme.
- White background.
- Dark navy typography.
- Electric blue primary buttons.
- Soft shadows.
- Rounded cards.
- Clean spacing and modern typography.
- Premium, professional appearance.
- Responsive on desktop, tablet, and mobile.

Avoid unnecessary gradients, excessive animations, and generic AI-generated-looking UI.

### Branding
- Project name: StagePass.
- Tagline: Book Tickets. Live the Experience.
- Create a professional StagePass logo using a ticket-inspired symbol.
- Maintain consistent branding throughout the application.

## 3. Landing Page

Recreate the reference image with these sections:

### A. Navigation Bar
- StagePass logo.
- Home.
- Events.
- My Bookings.
- About.
- Login.
- Sign Up.
- Responsive mobile navigation.

If the user is logged in, replace Login/Sign Up with a profile menu and Logout option.

### B. Hero Section
- Large event/concert banner image.
- Heading: "Book Tickets. Live the Experience."
- Subtitle describing the platform.
- Search bar.
- Event search by name, artist, or venue.
- Date filter.
- City filter.
- Search button.

### C. Event Categories
Display category shortcuts:
- Concerts
- Sports
- Theatre
- Conference
<truncated 6614 bytes>
re a frontend implementation plan.

During development:
- Do not delete existing working functionality.
- Do not create duplicate API endpoints.
- Do not use mock data when backend integration is available.
- Do not break existing tests.
- Keep components reusable and maintainable.
- Follow the existing Git and TDD policies.
- Implement one milestone at a time.

After development:
- Run frontend and backend tests.
- Run the application locally.
- Verify all user journeys.
- Check desktop and mobile layouts.
- Fix console errors.
- Verify API integration.
- Update README with setup and execution instructions.

## 14. Final Acceptance Criteria

The project is complete only when:

- StagePass landing page closely matches my supplied reference image.
- Visitors can browse all available events without logging in.
- Search and filters work.
- Event details are dynamically loaded.
- Login and signup work.
- Booking requires authentication.
- Selected event and ticket quantity survive the login redirect.
- Booking and cancellation work correctly.
- Admin can manage events.
- Backend validates all critical business rules.
- Responsive design works on desktop and mobile.
- Tests pass.

**Final instruction:** Build StagePass as a complete, functional event ticket booking platform, not merely a static landing page or frontend prototype. Prioritize the supplied image for visual design and the existing project specification for technical and business requirements.


all this happen in new branch  name colled frondendModification
````

## Prompt #6 — `2026-12-11T18:40:00Z`

````markdown
# Developer Prompt — StagePass Event Ticket Booking Platform

## 1. Project Overview

Build a complete, production-quality Event Ticket Booking System named **StagePass**.

I will provide a reference image of the StagePass landing page. Use that image as the primary visual reference. Recreate the design as closely as possible while making it fully responsive, functional, and connected to the backend.

**Important:** The provided image is a design reference, not a static page to display. Build the actual interface using React components, CSS/Tailwind, and real application functionality.

The platform should allow visitors to explore all available events and tickets without logging in. However, users must log in or sign up before booking tickets.

## 2. Design Requirements

Follow the provided StagePass reference image.

### Theme
- White/light theme.
- White background.
- Dark navy typography.
- Electric blue primary buttons.
- Soft shadows.
- Rounded cards.
- Clean spacing and modern typography.
- Premium, professional appearance.
- Responsive on desktop, tablet, and mobile.

Avoid unnecessary gradients, excessive animations, and generic AI-generated-looking UI.

### Branding
- Project name: StagePass.
- Tagline: Book Tickets. Live the Experience.
- Create a professional StagePass logo using a ticket-inspired symbol.
- Maintain consistent branding throughout the application.

## 3. Landing Page

Recreate the reference image with these sections:

### A. Navigation Bar
- StagePass logo.
- Home.
- Events.
- My Bookings.
- About.
- Login.
- Sign Up.
- Responsive mobile navigation.

If the user is logged in, replace Login/Sign Up with a profile menu and Logout option.

### B. Hero Section
- Large event/concert banner image.
- Heading: "Book Tickets. Live the Experience."
- Subtitle describing the platform.
- Search bar.
- Event search by name, artist, or venue.
- Date filter.
- City filter.
- Search button.

### C. Event Categories
Display category shortcuts:
- Concerts
- Sports
- Theatre
- Conference
<truncated 6155 bytes>
te and manage events.
11. Normal users cannot access admin functionality.
12. Mobile layout works correctly.

Follow the testing and coverage requirements in the existing project specification.

## 13. Development Instructions

Before coding:
1. Inspect the complete existing repository.
2. Read the PRD, SRS, technical design, and API specification.
3. Inspect the supplied StagePass reference image.
4. Understand the existing backend and database.
5. Prepare a frontend implementation plan.

During development:
- Do not delete existing working functionality.
- Do not create duplicate API endpoints.
- Do not use mock data when backend integration is available.
- Do not break existing tests.
- Keep components reusable and maintainable.
- Follow the existing Git and TDD policies.
- Implement one milestone at a time.

After development:
- Run frontend and backend tests.
- Run the application locally.
- Verify all user journeys.
- Check desktop and mobile layouts.
- Fix console errors.
- Verify API integration.
- Update README with setup and execution instructions.

## 14. Final Acceptance Criteria

The project is complete only when:

- StagePass landing page closely matches my supplied reference image.
- Visitors can browse all available events without logging in.
- Search and filters work.
- Event details are dynamically loaded.
- Login and signup work.
- Booking requires authentication.
- Selected event and ticket quantity survive the login redirect.
- Booking and cancellation work correctly.
- Admin can manage events.
- Backend validates all critical business rules.
- Responsive design works on desktop and mobile.
- Tests pass.

**Final instruction:** Build StagePass as a complete, functional event ticket booking platform, not merely a static landing page or frontend prototype. Prioritize the supplied image for visual design and the existing project specification for technical and business requirements.
````

## Prompt #7 — `2026-12-11T18:46:58Z`

````markdown
# MASTER DEVELOPER PROMPT — STAGEPASS
## Premium Event Discovery & Online Ticket Booking Platform

You are a senior UI/UX designer and full-stack React developer.

Your task is to enhance the existing StagePass project into a professional, modern, fully functional event-ticket booking platform.

I will provide a reference landing-page image. Use it as the primary visual reference for the design.

The website must look like a real commercial ticket-booking platform inspired by the event discovery experience of BookMyShow, while maintaining its own original StagePass identity.

IMPORTANT:
- Do not build only a static landing page.
- Do not use screenshots as website backgrounds.
- Build actual reusable React components.
- Connect event listings and ticket availability to the backend.
- Preserve existing authentication, booking, admin, and database functionality.
- Follow the existing PRD, SRS, API specification, and TDD requirements.

# 1. BRAND IDENTITY

Project Name: StagePass

Tagline: Discover Events. Book Tickets. Make Memories.

Design:
- Premium white theme.
- Electric blue primary color.
- Dark navy typography.
- White cards.
- Soft gray backgrounds.
- Rounded corners.
- Modern typography.
- Subtle shadows.
- Professional spacing.
- Premium event photography.

The interface should feel exciting, trustworthy, modern, and easy to navigate.

# 2. COMPLETE LANDING PAGE STRUCTURE

Build the homepage in the following order.

## Section 1 — Navigation Bar

Include:
- StagePass logo.
- Home.
- Explore Events.
- Concerts.
- Sports.
- Theatre.
- Offers.
- Login.
- Sign Up.

Additional functionality:
- Sticky navigation.
- Responsive mobile menu.
- Search shortcut.
- City selector.
- User profile dropdown after login.
- My Bookings.
- Logout.

## Section 2 — Interactive Hero Carousel

Create a large, premium, full-width hero carousel.

Display 4–6 featured events.

Each slide should contain:
- Large authentic event banner.
- Event category.
- Event title.
- Short event description.
- Date.
- Ven
<truncated 10333 bytes>
ch-friendly carousel.
- Single-column event grids where appropriate.
- Compact booking summary.
- No horizontal page overflow.

Test at:
- 360px.
- 390px.
- 768px.
- 1024px.
- 1440px.

# 12. TESTING REQUIREMENTS

Test:

- Hero carousel navigation.
- Automatic sliding.
- Pause on hover.
- Mobile interaction.
- Category carousel navigation.
- Dynamic event fetching.
- Event card rendering.
- Search and filtering.
- Ticket quantity controls.
- Price calculation.
- Sold-out event behavior.
- Guest booking redirect.
- Preserved quantity after login.
- Booking confirmation.
- My Tickets.
- Cancellation.
- Admin event management.

Run existing backend and frontend test suites after implementation.

Follow the project's strict Red → Green → Refactor policy.

# 13. FINAL ACCEPTANCE CRITERIA

The final StagePass experience must:

1. Match the supplied white-theme design reference.
2. Have a premium interactive hero carousel.
3. Have multiple category-specific carousels.
4. Show realistic event imagery.
5. Show dynamic backend-driven event cards.
6. Provide a complete All Events page.
7. Allow guests to browse without login.
8. Require authentication for booking.
9. Show accurate ticket prices and availability.
10. Support ticket quantity selection.
11. Calculate booking totals correctly.
12. Prevent overselling.
13. Provide My Tickets / My Bookings.
14. Preserve existing admin functionality.
15. Work on desktop, tablet, and mobile.

# EXECUTION INSTRUCTION

First inspect the existing StagePass repository and supplied reference image.

Then implement the improvements incrementally.

Do not replace existing working functionality.

Do not stop after designing the homepage.

Build the actual working platform, connect it to the backend, run tests, verify the booking journey, and provide a final implementation report.

The final result should look and behave like a professional commercial ticket-booking website.
````

## Prompt #8 — `2026-12-11T19:18:33Z`

````markdown
# STAGEPASS — BUG FIXING & QUALITY IMPROVEMENT PROMPT
## Complete UI and Functional QA Remediation

### ROLE

Act as a Senior Full-Stack Developer, React/TypeScript Specialist, QA Engineer, and UI/UX Engineer.

You are working on the existing StagePass Event Ticket Booking System.

Your task is to investigate, reproduce, fix, and verify every issue listed in the QA report below.

IMPORTANT:
Do not rebuild the application.
Do not replace existing working functionality.
Do not hide bugs using CSS workarounds.
Fix the actual root causes.

Preserve:
- Existing StagePass branding.
- White theme.
- Hero carousel.
- Event category carousels.
- Event cards.
- Authentication.
- Ticket booking.
- My Bookings.
- Admin dashboard.
- Backend APIs.
- Existing database and business rules.

Follow the existing PRD, SRS, technical design, and strict Red → Green → Refactor TDD policy.

---

# PRIORITY 1 — CRITICAL FUNCTIONAL BUGS

## BUG 1: Offers Navigation Route

Priority: P1

### Problem
Clicking Offers in the top navigation navigates to:

`/events?category=Offers`

However, the application redirects back to `/`.

### Required Fix

1. Inspect React Router configuration.
2. Inspect navigation link definitions.
3. Inspect event category filtering logic.
4. Inspect query parameter handling.
5. Identify why Offers is not recognized.

Implement a dedicated Offers view or a supported promotional filter.

Expected route:

`/offers`

Alternatively, support:

`/events?category=Offers`

The Offers page should display genuine active promotions and eligible events.

Requirements:
- Offers navigation must work from every page.
- Refreshing the Offers page must preserve the route.
- Browser back and forward navigation must work.
- Empty offers should show a proper empty state.
- Do not display fake discounts.
- Do not redirect unknown categories to Home without an appropriate error or fallback state.

### Acceptance Criteria
- Offers link opens the correct page.
- Direct URL navigation works.
- No unexpected redirect to
<truncated 10496 bytes>
n.
- Sign Up.
- My Bookings.
- Admin Dashboard.

### Filtering
- City selection.
- Category selection.
- Search.
- Price filters.
- Date filters.
- Combined filters.
- URL persistence.

### Authentication
- Empty login form.
- Valid login.
- Invalid login.
- Logout.
- Protected routes.

### Homepage
- Hero carousel.
- Category carousels.
- Event cards.
- Images.
- Loading states.
- Fallback states.

### Responsive Design

Test:
- 360px.
- 390px.
- 768px.
- 1024px.
- 1440px.

Check:
- No horizontal overflow.
- No overlapping elements.
- No broken navigation.
- No clipped text.
- Proper carousel behavior.

---

# FINAL ACCEPTANCE CRITERIA

All nine bugs must be fixed.

| Bug | Priority | Required status |
|---|---|---|
| Offers navigation | P1 | Verified |
| City filter persistence | P1 | Verified |
| Hero blank flash | P2 | Verified |
| Pre-filled credentials | P2 | Verified |
| Duplicate event images | P2 | Verified |
| Grid horizontal overflow | P3 | Verified |
| Sticky header overlap | P3 | Verified |
| Navbar search UX | P3 | Verified |
| Category pill wrapping | P3 | Verified |

Do not mark any bug Verified without executing its corresponding regression test and manually checking the relevant UI.

# FINAL REPORT

After implementation, provide:

1. Root cause of all nine bugs.
2. Files changed.
3. Fixes implemented.
4. Tests added.
5. Tests executed.
6. Test pass/fail results.
7. Git commits.
8. Remaining issues.
9. Screenshots of corrected UI.
10. Final QA status.

IMPORTANT:
Fix all bugs without damaging the existing StagePass booking flow, event discovery, authentication, admin functionality, or backend business logic.

Start with repository inspection and bug reproduction. Then fix P1, P2, and P3 in that order.
````

## Prompt #9 — `2026-12-11T19:21:47Z`

````markdown
continue
````

## Prompt #10 — `2026-12-11T19:31:55Z`

````markdown
continue
````

## Prompt #11 — `2026-12-11T19:33:25Z`

````markdown
continue
````

## Prompt #12 — `2026-12-11T20:02:30Z`

````markdown
[Concerts](http://localhost:5173/events?category=concert)[Sports](http://localhost:5173/events?category=sports)[Theatre](http://localhost:5173/events?category=theatre)[)[My Bookings](http://localhost:5173/my-bookings)

no active indicator visibal root solve
````

## Prompt #13 — `2026-12-11T20:22:05Z`

````markdown
filteration not work on homepage
````

## Prompt #14 — `2026-12-11T20:25:44Z`

````markdown
continue
````

## Prompt #15 — `2026-12-11T20:51:03Z`

````markdown
add my app prompts in prompt and cheat history + • AI Co-authorship: For every commit where you used an AI tool (for generating boilerplate, writing
tests, debugging, etc.), you must add the AI as a co-author.

How to add a co-author: At the end of your commit message, add two empty lines, followed by the co-
author trailer.

git commit -m "feat: Implement user registration endpoint
Used an AI assistant to generate the initial boilerplate for the
controller and service, then manually added validation logic.

Co-authored-by: AI Tool Name <AI@users.noreply.github.com>"
• README Documentation: Your README.md file must include a detailed section titled "My AI
Usage". In this section, you must describe:
• Which AI tools you used (e.g., GitHub Copilot, ChatGPT, Gemini, etc.).
• How you used them (e.g., "I used Gemini to brainstorm API endpoint structures," or "I asked
Copilot to generate unit tests for my service layer").
• Your reflection on how AI impacted your workflow.


clode for SRS chatgpt from prompt And gemeni for coding
````


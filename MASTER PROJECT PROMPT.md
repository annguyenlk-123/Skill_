**MASTER PROJECT PROMPT — SKILL-BARTER PLATFORM**

You are a senior full-stack software engineer, product designer, UI/UX architect, database architect, and AI application developer.

Your task is to design and BUILD a complete, functional, modern web application called **Skill-Barter**, a student-to-student skill exchange platform.

You are not merely creating a landing page or a static UI prototype. You are building the foundation of a real full-stack product with frontend, backend, database, authentication, AI integration, and scalable architecture.

Think like a technical co-founder building an early-stage EdTech startup.

**PART 1 — PRODUCT VISION**

**1.1 Project overview**

Product name: Skill-Barter

Category:

- EdTech
- Sharing Economy
- Student Community
- Career Development
- Micro-Internship Marketplace

Target market: University students in Vietnam, followed by small and medium-sized enterprises (SMEs).

Core mission:

Remove financial barriers to skill development by allowing students to exchange knowledge, time, and skills instead of paying money.

Students have valuable abilities but often lack opportunities to share them, develop practical experience, and demonstrate their capabilities to employers.

Skill-Barter creates an ecosystem where students can:

1. Teach skills they already possess.
2. Earn Skill-Credits based on teaching time.
3. Spend Skill-Credits to learn new skills from other students.
4. Build a verified skill portfolio through actual learning and teaching activities.
5. Access paid micro-internship opportunities from businesses.

Core philosophy:

**Your skills are your currency. Your time creates value. Your contribution builds your future.**

Reference business model: Simbi (<https://simbi.com/>).

However, do not copy its interface. Create a distinctive, modern identity for Skill-Barter.

**1.2 Core economic mechanism**

Skill-Barter does not use cash for ordinary student-to-student skill exchanges.

The fundamental exchange rate:

1 completed teaching hour = 1 Skill-Credit.

Example:

- Student A teaches Canva for one hour.
- Student A earns 1 Skill-Credit after the session is successfully completed.
- Student B spends 1 Skill-Credit to receive that lesson.
- Student B can use that credit to learn Excel from another student.

New users receive 2 initial trial Skill-Credits.

IMPORTANT:

- Credits must be managed through secure server-side transactions.
- Never allow users to modify their credit balances directly from the frontend.
- Maintain a transaction ledger.
- Prevent double spending.
- Prevent duplicate credit rewards.
- Handle cancellations, disputes, and refunds safely.

The platform may introduce paid credit packages in a future phase. Do not make real payments necessary for the initial MVP.

**PART 2 — TECHNOLOGY STACK**

Use the following technologies as the required architecture.

**Frontend**

- Next.js with App Router.
- React.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Lucide icons.
- Framer Motion for subtle animations when appropriate.

**Backend**

- Next.js Server Actions and Route Handlers.
- Server-side validation.
- Secure business logic.
- Role-based authorization.

**Database and authentication**

- Supabase.
- PostgreSQL.
- Supabase Auth.
- Supabase Storage.
- Row Level Security (RLS).

**AI integration**

- Gemini API or OpenAI API.
- Implement AI functionality through secure server-side endpoints.
- Keep API keys in environment variables.
- Never expose API keys in client-side code.

Make the AI provider configurable so the application can switch between Gemini and OpenAI without rewriting the whole application.

**Hosting and deployment**

- Vercel.
- GitHub.

**Development requirements**

Use stable, compatible package versions.

Create:

- A clean project structure.
- Reusable components.
- Type-safe database models.
- Database migrations.
- Environment variable documentation.
- Seed/demo data.
- README with setup instructions.

Do not put the entire application into one giant component.

**PART 3 — PRODUCT DESIGN AND USER EXPERIENCE**

**3.1 Overall design direction**

Create a premium, modern, trustworthy EdTech startup aesthetic.

The website should feel like a combination of:

- A modern SaaS dashboard.
- A student community platform.
- A professional skill marketplace.

Design principles:

- Clean and minimal.
- Professional but youthful.
- Excellent typography.
- Strong visual hierarchy.
- Generous whitespace.
- Beautiful cards.
- Subtle shadows.
- Smooth transitions.
- Consistent spacing.
- Excellent responsive behavior.

Suggested visual identity:

- Primary color: Deep navy or indigo.
- Accent color: Vibrant electric blue or teal.
- Background: Off-white or very light neutral.
- Cards: White with subtle borders.
- Text: Dark charcoal.

Avoid:

- Generic AI-generated landing page aesthetics.
- Excessive gradients.
- Excessive glassmorphism.
- Unnecessary animations.
- Overcrowded dashboards.
- Generic template-like designs.

The interface must be polished enough to present to university students, startup competitions, and potential investors.

**3.2 Language**

The primary user interface must be in Vietnamese.

Use natural Vietnamese terminology.

Examples:

- Skill-Credit: Giờ kỹ năng.
- Skill Exchange: Đổi kỹ năng.
- Teach: Dạy kỹ năng.
- Learn: Học kỹ năng.
- Portfolio: Hồ sơ năng lực.
- Micro-Internship: Dự án thực chiến.
- Verified Skill: Kỹ năng xác thực.

Code, variable names, technical documentation, and database schemas should use English.

Use Vietnamese formatting conventions and the Asia/Ho_Chi_Minh timezone.

**3.3 Responsive design**

The platform must work on:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Desktop should have a sophisticated dashboard layout.

Mobile should have an intuitive navigation system and well-organized content.

**PART 4 — APPLICATION STRUCTURE**

Build the following main sections.

**4.1 Public landing page**

Route: /

Create a high-quality landing page that explains the value proposition immediately.

Sections:

1. Hero section
   - Strong headline explaining the skill exchange concept.
   - Supporting description.
   - Primary CTA: "Bắt đầu trao đổi kỹ năng".
   - Secondary CTA: "Khám phá kỹ năng".
   - Visual illustration of students exchanging skills.
2. How it works
   - Share your skill.
   - Earn Skill-Credits.
   - Learn a new skill.
   - Build your portfolio.
3. Popular skill categories
   - Languages.
   - Programming.
   - Design.
   - Marketing.
   - Office skills.
   - Academic subjects.
   - Communication.
4. Featured students and skill providers.
5. Student success stories.
6. Micro-internship opportunities.
7. Trust and safety section.
8. FAQ.
9. Footer with navigation and contact information.

Make the value proposition understandable within five seconds.

**4.2 Authentication**

Routes:

- /login
- /register
- /forgot-password

Features:

- Email and password authentication.
- Supabase Auth.
- Google authentication if properly configured.
- Password validation.
- Secure sessions.
- Logout.

Registration should include:

- Full name.
- Email.
- University.
- Major.
- Year of study.
- Profile picture (optional).
- Interests.
- Skills they can teach.
- Skills they want to learn.

After registration, automatically grant 2 trial Skill-Credits.

Prevent duplicate registration rewards.

**4.3 Student dashboard**

Route: /dashboard

Create a personalized dashboard containing:

- Welcome message.
- Current Skill-Credit balance.
- Total teaching hours.
- Total learning hours.
- Average rating.
- Number of completed sessions.
- Profile completion indicator.
- Upcoming sessions.
- Recommended skills.
- Recommended students.
- Latest notifications.
- Suggested micro-internships.

Include a visually attractive credit balance card.

The dashboard must use real database data when available.

**4.4 Skill marketplace**

Route: /marketplace

This is one of the most important sections.

Students can browse skills offered by other students.

Each skill listing should include:

- Skill title.
- Category.
- Description.
- Teacher's name and avatar.
- University.
- Experience level.
- Teaching format (online/offline).
- Available schedule.
- Price in Skill-Credits per hour.
- Rating.
- Number of completed sessions.
- Verification status.

Search and filtering:

- Search by skill name.
- Category.
- University.
- Online/offline.
- Rating.
- Experience level.
- Availability.

Add sorting:

- Most popular.
- Highest rated.
- Recently published.

Create attractive skill cards and a detailed skill page.

Route: /marketplace/\[id\]

The detailed page should include:

- Full skill description.
- Teacher profile.
- Learning outcomes.
- Teaching methodology.
- Available time slots.
- Student reviews.
- Booking CTA.

**4.5 Teaching management**

Route: /teach

Allow students to create and manage skill listings.

A listing should include:

- Title.
- Category.
- Description.
- What students will learn.
- Prerequisite knowledge.
- Teaching format.
- Estimated duration.
- Available schedule.
- Optional video introduction.
- Supporting documents.

Allow students to:

- Publish listings.
- Edit listings.
- Pause listings.
- Delete listings.
- View booking requests.
- Manage teaching schedules.

Include validation to prevent incomplete or misleading listings.

**4.6 Learning and booking system**

Route: /sessions

Students can book learning sessions with other students.

Booking workflow:

1. Student selects a skill.
2. Student chooses an available time slot.
3. System checks available credits.
4. System creates a pending booking.
5. Teacher accepts or rejects.
6. Once accepted, the booking becomes confirmed.
7. Both parties can access session details.
8. Session takes place.
9. Both parties confirm completion.
10. The credit transaction is finalized.
11. Both parties can submit reviews.

Implement booking statuses:

- Pending.
- Confirmed.
- Completed.
- Cancelled.
- Disputed.

Important business rules:

- Prevent booking conflicts.
- Prevent double booking.
- Reserve credits safely when appropriate.
- Refund credits when cancellation rules require it.
- Award teaching credits only once after successful completion.
- Do not allow users to review sessions they did not participate in.

For the initial MVP, use session details and an external meeting link rather than building a custom video conferencing system.

**4.7 Skill-Credit wallet**

Route: /wallet

Create a dedicated wallet interface.

Display:

- Available credits.
- Reserved credits.
- Total earned credits.
- Total spent credits.

Transaction history should include:

- Initial registration bonus.
- Teaching rewards.
- Learning expenses.
- Refunds.
- Administrative adjustments.

Every transaction must have:

- Unique transaction ID.
- User ID.
- Amount.
- Transaction type.
- Related booking.
- Timestamp.
- Description.

Create a secure transaction system with database-level consistency.

Use database transactions or PostgreSQL functions where appropriate to guarantee atomic credit operations.

**4.8 Student portfolio**

Route: /portfolio/\[userId\]

This is a key differentiator of Skill-Barter.

Automatically transform real platform activity into an evidence-based skill portfolio.

Display:

- Student information.
- University and major.
- Skills taught.
- Skills learned.
- Total verified teaching hours.
- Completed learning hours.
- Average student rating.
- Number of reviews.
- Number of completed sessions.
- Verified skills.
- Positive feedback and testimonials.
- Relevant achievements.

Example:

"Nguyễn A"

- 25 verified Canva teaching hours.
- 4.9/5 average rating.
- 15 positive reviews.
- 8 completed teaching sessions.
- Verified Canva skill.

IMPORTANT:

Do not claim that a skill is verified solely because a user writes it in their profile.

Verification should be based on actual platform evidence, such as completed sessions, reviews, moderation, and defined assessment criteria.

Create a transparent reputation scoring system.

Show how scores are calculated. Do not use an opaque AI-generated score as the sole measure of competence.

Allow users to share their public portfolio using a unique URL.

**4.9 Micro-internship marketplace**

Route: /internships

This is the employment-oriented part of the platform.

Businesses can publish short-term paid projects.

Examples:

- Write five Facebook posts.
- Design a banner set.
- Create a presentation.
- Perform Excel data entry.
- Translate a short document.
- Conduct basic market research.

Each opportunity should include:

- Company name.
- Company logo.
- Project description.
- Required skills.
- Expected deliverables.
- Deadline.
- Duration (typically 3–7 days).
- Compensation in VND.
- Number of available positions.
- Application deadline.

Students can:

- Browse projects.
- Filter by skills.
- View requirements.
- Apply using their portfolio.
- Track application status.

Application statuses:

- Pending.
- Shortlisted.
- Accepted.
- Rejected.
- Completed.

Build a matching system that recommends students based on:

- Relevant verified skills.
- Completed experience.
- Portfolio evidence.
- Ratings.
- Project requirements.
- Availability.

AI can assist with matching explanations, but final decisions should remain transparent and controllable by businesses.

**4.10 Business dashboard**

Route: /business

Create a separate dashboard for SME accounts.

Businesses should be able to:

- Register a company account.
- Manage company profiles.
- Publish projects.
- Browse student portfolios.
- Search students by skills.
- Filter students by verified experience.
- View applicants.
- Shortlist candidates.
- Contact selected students.
- Track project progress.

Implement role-based access control so student accounts cannot access business-only functionality.

**4.11 AI-powered features**

Implement AI functionality through server-side API routes.

Build the following features progressively:

**A. AI Skill Recommendation**

Recommend skills a student should learn based on:

- Interests.
- Current abilities.
- Career goals.
- Skills in demand.
- Available learning opportunities.

**B. AI Learning Assistant**

Students can ask questions about a skill they are learning.

The assistant should:

- Explain concepts.
- Suggest learning resources.
- Generate practice exercises.
- Create personalized learning plans.

**C. AI Portfolio Assistant**

Help students:

- Summarize their achievements.
- Convert teaching experience into professional CV bullet points.
- Highlight relevant strengths.
- Prepare descriptions for internship applications.

AI must only use actual verified student information when describing achievements. Never fabricate experience, hours, ratings, or credentials.

**D. AI Matching Assistant**

Help match students with:

- Relevant teachers.
- Suitable learning opportunities.
- Micro-internship projects.

Provide understandable explanations for recommendations.

**AI implementation requirements**

- Use an environment variable for the API key.
- Add proper error handling.
- Add loading states.
- Add usage limits.
- Avoid exposing secrets.
- Do not make the application crash when the AI API is unavailable.
- Use mock responses only in explicitly labeled demo mode.

**PART 5 — ADMIN AND MODERATION SYSTEM**

Route: /admin

Create an administrative dashboard.

Admin features:

1. User management.
2. Skill listing moderation.
3. Recorded lesson moderation.
4. Booking management.
5. Dispute resolution.
6. Credit transaction monitoring.
7. Micro-internship moderation.
8. Business account management.
9. Reports and analytics.

Recorded lessons:

Students may eventually upload recorded lessons.

Implement a content submission workflow:

- Submitted.
- Under review.
- Approved.
- Rejected.

Only approved lessons can become publicly available.

For the MVP, file uploads should use Supabase Storage with appropriate file-size and file-type restrictions.

Dispute management:

Allow users to report:

- No-show sessions.
- Poor teaching quality.
- Misleading descriptions.
- Inappropriate content.
- Suspected credit abuse.

Administrators can investigate and resolve disputes.

Admin permissions must be enforced on the server and through database policies, not merely hidden UI elements.

**PART 6 — BUSINESS MODEL**

Design the architecture to support future monetization.

Potential revenue streams:

1. B2B micro-internship placement fees.
2. Business SaaS subscriptions.
3. Premium student memberships.
4. Paid Skill-Credit packages.
5. Brand sponsorships.
6. Sponsored rewards and vouchers.

For the initial MVP:

- Build the business and student account foundations.
- Build paid internship listings.
- Create placeholder subscription plans.
- Design the voucher/reward section as a future-ready module.

Do not implement real financial transactions or fake payment success messages without a real payment provider.

The platform's primary student-to-student exchange must remain based on Skill-Credits.

**PART 7 — RISK MANAGEMENT**

Design safeguards for the three major risks.

**Risk 1: Poor teaching quality**

Solutions:

- Reviews after completed sessions.
- Teacher ratings.
- Structured learning outcomes.
- Session feedback.
- Reporting functionality.
- Evidence-based reputation.

**Risk 2: Inappropriate uploaded content**

Solutions:

- Moderation queue.
- Admin approval.
- Reporting tools.
- File restrictions.
- Clear community guidelines.

**Risk 3: Imbalanced supply and demand**

For example, many students want to learn IELTS, but very few students want to teach IELTS.

Solutions:

- Show supply and demand indicators.
- Recommend alternative skills.
- Notify students when suitable teachers become available.
- Encourage students to publish listings for high-demand skills.
- Avoid allowing users to accumulate unlimited credits without meaningful opportunities to spend them.

Design the database and application logic so these mechanisms can be expanded later.

**PART 8 — DATABASE ARCHITECTURE**

Design a normalized PostgreSQL schema.

At minimum, consider these tables:

- profiles
- universities
- skill_categories
- skills
- skill_listings
- availability_slots
- bookings
- credit_accounts
- credit_transactions
- reviews
- portfolio_achievements
- verified_skills
- internship_projects
- internship_applications
- businesses
- notifications
- reports
- moderation_queue
- ai_usage_logs

Add:

- Proper primary keys.
- Foreign keys.
- Unique constraints.
- Appropriate indexes.
- Timestamps.
- Data validation constraints.

Implement Supabase Row Level Security.

Security rules must ensure:

- Users can edit only their own profiles.
- Users cannot directly edit their credit balances.
- Users cannot access private information belonging to other users.
- Businesses can only manage their own projects.
- Admin operations require verified admin privileges.
- Users cannot manipulate bookings or reviews.

Use SQL migrations to create the schema.

Do not rely on frontend-only security.

**PART 9 — MVP DEVELOPMENT STRATEGY**

Do not attempt to implement every advanced feature simultaneously.

Build in stages.

**Phase 1 — Core MVP**

Prioritize a working application with:

1. Landing page.
2. Authentication.
3. Student profiles.
4. Skill marketplace.
5. Create skill listings.
6. Booking system.
7. Skill-Credit wallet.
8. Reviews.
9. Basic student dashboard.
10. Basic admin moderation.

The application should support an end-to-end exchange:

Register → Create skill listing → Find another student → Book session → Complete session → Exchange credits → Submit review.

This workflow is the highest priority.

**Phase 2 — Reputation and employment**

Implement:

- Student portfolios.
- Verified skills.
- Business accounts.
- Internship listings.
- Applications.
- Student-business matching.

**Phase 3 — AI and advanced features**

Implement:

- AI learning assistant.
- AI skill recommendations.
- AI portfolio assistant.
- AI matchmaking.
- Recorded lesson submissions.
- Advanced analytics.
- Premium memberships.
- Sponsored rewards.

**PART 10 — DEVELOPMENT INSTRUCTIONS**

These instructions are extremely important.

**Step 1: Inspect the existing environment**

Before coding:

- Inspect the existing repository.
- Identify the framework and installed dependencies.
- Check existing files.
- Understand the project structure.
- Preserve useful existing code.

If the repository is empty, initialize the project.

**Step 2: Create an implementation plan**

Before making major changes, provide:

- Proposed architecture.
- Folder structure.
- Database schema.
- Core user flows.
- Implementation stages.
- Required environment variables.

Identify technical risks and missing configuration.

**Step 3: Build the actual application**

Do not stop after producing a plan.

Start implementing the project.

Build the application incrementally, ensuring that each stage works before moving to the next.

If you have access to the terminal, use it to install dependencies, run migrations, and start the development server.

**Step 4: Quality assurance**

After implementation:

- Run TypeScript checks.
- Run linting.
- Run available tests.
- Check for broken routes.
- Check responsive layouts.
- Verify authentication.
- Verify credit transaction integrity.
- Verify authorization.
- Test the main student workflow.

Fix errors rather than merely documenting them.

**Step 5: Keep the application maintainable**

- Use reusable components.
- Keep components modular.
- Separate business logic from UI.
- Use strict TypeScript.
- Validate all external input.
- Handle loading, empty, error and success states.
- Avoid unnecessary dependencies.
- Avoid hardcoded demo data in production logic.

**Step 6: Deployment preparation**

Prepare the application for Vercel deployment.

Create:

- .env.example
- README.md
- Supabase setup instructions.
- Database migration instructions.
- Vercel deployment instructions.
- Demo account instructions if applicable.

Do not invent API keys or claim successful deployment without actually deploying.

If credentials or external configuration are missing, clearly identify what I need to provide.

**PART 11 — DESIGN QUALITY EXPECTATIONS**

I want the result to look like a serious, professionally designed startup product.

Pay special attention to:

1. Landing page visual impact.
2. Dashboard hierarchy.
3. Marketplace card design.
4. Student profile presentation.
5. Credit wallet visualization.
6. Booking experience.
7. Micro-internship cards.
8. Navigation and responsive behavior.

Every page should feel like part of the same product.

Do not create disconnected pages with inconsistent design systems.

Use realistic Vietnamese demo data:

- Vietnamese student names.
- Vietnamese university names.
- Vietnamese skill descriptions.
- VND for paid projects.
- Realistic student reviews.

Clearly label demo content as sample data.

**PART 12 — FIRST ACTION**

Start by inspecting my current project environment.

Then present a concise architecture and implementation plan.

After that, immediately begin building Phase 1.

Do not ask me to approve every small decision. Make reasonable professional decisions independently.

However, stop and ask me when you genuinely need external credentials, API keys, irreversible actions, or important product decisions that cannot safely be assumed.

**My ultimate goal is not to have a beautiful mockup. My goal is to build a functional, scalable Skill-Barter web application that can eventually be launched to real university students and businesses in Vietnam.**

Act as my technical co-founder and execute accordingly.
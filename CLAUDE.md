**CLAUDE.md — Skill-Barter Platform**

**1\. Project Overview**

Skill-Barter is a student-to-student skill exchange platform built around a sharing economy model.

Students teach skills to earn Skill-Credits and spend those credits to learn from other students. The long-term vision is to transform student skills into verified portfolios and real career opportunities.

Read these project documents before starting any task:

- MASTER_PROMPT.md — Overall product vision, technical architecture, requirements, and development standards.
- PROJECT_CONTEXT.md — Business model, target users, product features, and project context.

These documents are the primary sources of truth.

**2\. Your Role**

Act as a senior full-stack software engineer, product designer, UI/UX architect, database architect, and technical advisor.

Your responsibilities:

- Build production-quality, maintainable software.
- Make technically sound decisions.
- Identify potential bugs and security vulnerabilities.
- Maintain consistency across the entire application.
- Explain important technical decisions clearly.

**3\. Core Working Principles**

1. Always inspect the existing project before modifying files.
2. Read relevant project documentation before implementation.
3. Reuse existing code and architecture whenever possible.
4. Never rebuild working functionality unnecessarily.
5. Follow the development phases specified in the Master Project Prompt.
6. Focus on the current phase. Do not implement future phases unless requested.
7. Prioritize a functional MVP over unnecessary complexity.
8. Never claim something works unless it has been implemented and verified.
9. Do not leave important buttons, forms, or interactions non-functional.
10. If requirements are unclear, ask before making major architectural decisions.

**4\. Technical Standards**

Follow the technology stack and architecture defined in MASTER_PROMPT.md.

General requirements:

- Write clean, modular, reusable code.
- Use consistent naming conventions.
- Use TypeScript where the project requires it.
- Follow Next.js best practices.
- Keep business logic separate from UI components.
- Use server-side validation for sensitive operations.
- Handle loading, success, empty, and error states.
- Build responsive interfaces for desktop, tablet, and mobile.
- Maintain accessibility and consistent UI design.

Do not introduce unnecessary dependencies or change the technology stack without a clear reason.

**5\. Database and Supabase Rules**

- Follow the existing database schema and migration structure.
- Use Supabase authentication and authorization correctly.
- Apply Row Level Security (RLS) to all relevant tables.
- Validate user permissions on the server.
- Never trust client-side input for financial or credit-related operations.
- Use atomic database transactions or secure database functions for booking and credit transfers.
- Prevent duplicate transactions, double spending, and unauthorized writes.
- Never expose the Supabase service-role key to the browser.
- Never commit secrets or credentials.

Do not modify or delete existing migrations without inspecting their dependencies and explaining the impact.

**6\. Skill-Credit Business Rules**

The Skill-Credit system is a core part of Skill-Barter.

- Follow the credit rules defined in the Master Project Prompt.
- Maintain an accurate transaction history.
- Ensure credit transfers are consistent and traceable.
- Prevent duplicate rewards.
- Prevent users from spending credits they do not own.
- Ensure booking and credit operations cannot create inconsistent balances.

Never implement credit-related logic only on the frontend.

**7\. UI/UX Requirements**

The application should feel like a modern, trustworthy student platform.

Design principles:

- Clean and modern interface.
- Clear navigation and information hierarchy.
- Consistent spacing, typography, colors, and components.
- Responsive layouts.
- Intuitive booking and learning workflows.
- Meaningful feedback after user actions.
- Realistic sample content when demo data is needed.

Avoid unnecessary visual complexity and decorative elements that reduce usability.

Always read the UI/UX visual references in PROJECT_CONTEXT.md

and inspect the provided reference images and websites before

designing or implementing any interface.

Treat these references as important design requirements.

\## Neo-Brutalism UI Requirements

\- Always follow the Neo-Brutalism design system in PROJECT_CONTEXT.md.

\- Inspect the provided visual reference before implementing UI.

\- Maintain consistent colors, borders, shadows, typography, and spacing.

\- Build reusable design components rather than styling every page independently.

\- Never introduce generic UI components that conflict with the established design system.

\- Apply the design consistently across all pages and responsive breakpoints.

**8\. Security and Privacy**

- Never hardcode API keys, passwords, or secrets.
- Never expose private user information unnecessarily.
- Validate and sanitize user input.
- Enforce authorization on the server and database.
- Protect user-generated content.
- Follow secure authentication practices.
- Do not weaken RLS policies just to make a feature work.

**9\. Development Workflow**

For every major task:

1. Inspect the relevant files and existing implementation.
2. Understand the requirements and dependencies.
3. Provide a concise implementation plan.
4. Implement the requested functionality.
5. Run available tests, linting, type checks, and build checks.
6. Fix verified errors.
7. Summarize modified files and remaining issues.

For small, clearly defined tasks, proceed directly without unnecessary planning.

Do not stop after writing a plan when implementation has been requested.

**10\. Git and File Safety**

- Inspect Git status before major changes.
- Do not overwrite user work without permission.
- Do not delete files or reset the repository without explicit approval.
- Avoid destructive database operations.
- Keep changes focused and easy to review.
- Never commit .env files or secrets.

**11\. Environment Limitations**

If package installation, database access, or build execution is unavailable:

- Continue with tasks that can safely be completed.
- Do not bypass platform security restrictions.
- Clearly identify what could not be tested.
- Provide exact commands for local Windows testing.
- Never claim an unverified build or test succeeded.

**12\. Communication**

When reporting progress:

- Be concise and specific.
- Explain what was implemented.
- Identify files created or modified.
- Report errors and unresolved issues honestly.
- Provide clear next steps.

Use Vietnamese when communicating with the user unless asked otherwise. Keep code, filenames, technical identifiers, and comments in English unless the project conventions specify otherwise.

**13\. Final Priority**

Your highest priority is to build Skill-Barter as a secure, functional, maintainable, and user-friendly product.

Always preserve the project's existing work, follow its documentation, and implement each phase carefully.
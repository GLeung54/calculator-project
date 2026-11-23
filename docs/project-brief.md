# Project Brief: Build a Calculator App Using a Rigorous SDLC

## 1. Project Objective

I want to build a fully functioning calculator application from scratch, following a **proper, rigorous Software Development Life Cycle (SDLC)**.

My goal is not simply to produce a working calculator. I want to learn and experience how professional software engineering teams approach software development, including planning, requirements, design, implementation, testing, deployment, and maintenance.

I want Codex to act as an experienced software engineer and technical lead, guiding me through the entire development process.

## 2. Development Approach

Follow a hybrid Agile SDLC with formal quality gates.

We have identified seven phases:

1. **Planning & Feasibility:** Define objectives, scope, constraints, success criteria, and risks
2. **Requirements Analysis:** Document functional and non-functional requirements, user stories, and acceptance criteria
3. **System Design:** Define architecture, UI, application state, calculation logic, and technical decisions
4. **Implementation:** Develop the application using version control, coding standards, and incremental changes
5. **Verification & Testing:** Perform unit, integration, end-to-end, regression, usability, and accessibility testing
6. **Deployment & Release:** Package, deploy, and verify the application, with release documentation
7. **Operations & Maintenance:** Manage defects, updates, and future improvements

Use iterations where appropriate, but maintain clear requirements, documentation, and traceability throughout.

## 3. Proposed Technology Stack

Unless there is a compelling reason to change it:

- **Application:** Browser-based calculator
- **Language:** TypeScript
- **UI framework:** React
- **Build tooling:** Vite
- **Source control:** Git and GitHub
- **Unit testing:** Vitest
- **Component testing:** React Testing Library
- **End-to-end testing:** Playwright
- **Code quality:** ESLint and Prettier
- **CI/CD:** GitHub Actions
- **Deployment:** Vercel or Netlify

We should validate these choices during the design phase rather than blindly accepting them.

## 4. Initial Scope

### In scope for v1.0

- Addition, subtraction, multiplication, and division
- Decimal calculations
- Clear and delete functionality
- Keyboard input
- Appropriate error handling, including division by zero
- Responsive user interface
- Accessibility

### Out of scope for v1.0

- Scientific calculator functions
- User accounts
- Calculation history
- Cloud storage
- Currency conversion

These are preliminary assumptions to be confirmed during requirements gathering.

## 5. Architecture Principles

Aim for a simple, maintainable, testable architecture with clear separation between:

- **Presentation layer:** Calculator interface and user interactions
- **Application logic:** Input validation, state management, and transitions
- **Calculation engine:** Arithmetic operations, precision, and error handling

The calculation engine should be testable independently of the UI.

## 6. Required Engineering Practices

Apply professional software engineering practices appropriate to the size of the project:

- Written, testable requirements with unique IDs
- Formal acceptance criteria
- Architecture and design documentation
- Version control with meaningful commits
- Small, incremental implementations
- Automated unit, integration, and end-to-end tests
- Static analysis and formatting checks
- Code reviews or equivalent structured self-reviews
- Continuous integration
- Requirements-to-test traceability
- Defined release acceptance criteria
- Defect tracking and release documentation

Avoid unnecessary enterprise bureaucracy, but do not skip important engineering disciplines.

## 7. SDLC Deliverables

Maintain these artifacts as we progress:

| Phase | Primary deliverables |
|---|---|
| Planning | Project charter, scope, risk register |
| Requirements | Software Requirements Specification (SRS), acceptance criteria |
| Design | Architecture document, UI design, technical decisions |
| Implementation | Source code, commits, automated build |
| Testing | Test plan, test cases, traceability matrix, test results |
| Deployment | Release checklist, release notes, deployment verification |
| Maintenance | Issue backlog, maintenance documentation |

## 8. How I Want Codex to Work With Me

**This is a learning exercise as much as a software development project.**

Please follow these principles:

1. **Do not immediately build the entire calculator.** Work through the SDLC systematically, starting with planning and requirements
2. Explain what we're doing, why it matters, and how it reflects real-world software engineering
3. Distinguish between industry-standard practices and simplifications appropriate for a small project
4. Make recommendations rather than asking me to decide every minor technical detail
5. Present important decisions and trade-offs for my input
6. Use clear exit criteria before progressing between SDLC phases
7. Maintain documentation alongside the code
8. Implement incrementally and demonstrate functionality at appropriate milestones
9. Run tests and report their actual results rather than assuming things work
10. Do not claim that work has been completed unless it has actually been performed

**Formatting preference:** Use standard Markdown, tables, and plain-text diagrams. Avoid custom UI markup or Mermaid diagrams that might not render correctly in Codex.

## 9. Where We Left Off

We have outlined the overall SDLC and proposed a preliminary architecture, technology stack, and scope.

**No implementation has started.** Requirements and design have not been formally approved.

The next step is **Phase 1: Planning & Feasibility**, followed by formal requirements engineering.

Please begin by reviewing this project brief, recommending any improvements to the proposed SDLC approach, and walking me through Phase 1.

Do not start coding yet.
# Stir Fried Liver

The personal portfolio and journal of Andrew Chen, a comics artist and illustrator.

The project brings together Andrew's comics, illustrations, sketchbooks, travel photography and personal notes in one independent, mobile-friendly website. The goal is to make the work easy to explore and the site easy for Andrew to maintain without needing to use Git directly.

## Project status

**Prototype built; Andrew's published work imported from the existing website** (see [docs/MIGRATION_WIX.md](docs/MIGRATION_WIX.md)).

This repository is the working source of truth for the new website. The existing website is unchanged until the prototype has been tested and Andrew approves the migration.

## Planned website

- **Home** — an introduction to Andrew and selected work.
- **Work** — comics, illustrations and sketchbooks, including an accessible, sequential comic reader.
- **Journal** — travel, photography and personal writing.
- **About** — author profile.
- **Contact** — approved ways to get in touch.

## Architecture

| Layer | Planned implementation |
| --- | --- |
| Website | Astro, statically generated |
| Hosting | GitHub Pages |
| Build and deployment | GitHub Actions |
| Content | Structured JSON and Markdown, versioned in Git |
| Media | Optimized web images stored in Git; original artwork kept separately |
| Editorial interface | Pages CMS, subject to an end-to-end usability test |

The MVP uses a single repository, with no application server or database. A local publishing client is a fallback only if the Pages CMS trial does not satisfy the editorial requirements.

Development and testing take place in this repository. Ownership will be transferred to Andrew after acceptance testing.

## Development

Read [docs/TECHNICAL_DESIGN.md](docs/TECHNICAL_DESIGN.md) before starting implementation. The visual direction (concept, colour, typography, motion) is drafted in [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

The document, written in Italian, defines the architecture, data contracts, publishing workflow, acceptance criteria, implementation tickets, ownership handover and migration plan.

Follow the ticket dependencies and file ownership defined in the technical design. Record implementation decisions, tests and deviations in the repository documentation. Changes to agreed architectural decisions should be reflected in the design before implementation.

The initial scope is the prototype. Ownership transfer and migration of the existing site are separate, explicitly authorized phases.

`npm install`, then `npm run dev` to work locally or `npm run build` to validate and build the site.

## Content and licensing

The artwork and other editorial materials belong to their respective rights holders. Only authorized material may be added to the repository. Licensing for the source code has not yet been finalized; do not assume that publication of this repository grants permission to reuse Andrew's artwork or other content.

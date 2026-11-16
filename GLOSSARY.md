# WayPoint

A terminal-first workspace that walks a piece of work through a fixed sequence of AI-assisted stages, from first questions to retro.

## Language

### Building features

**Build**:
The sidebar view, beside Files and Git, that lists a Space's Features and starts new ones.
_Avoid_: Workflows panel, Pipeline

**Feature**:
One piece of work being carried through a Workflow, kept as its own folder in the repo's scratch area.
_Avoid_: Build (as the unit of work), Task, Project

**Workflow**:
The named recipe of Stages a Feature follows, such as "Matt Pocock".
_Avoid_: Flow, Pipeline

**Route**:
A variant path through a Workflow that can rename or reshape its Stages, such as Default or Wayfinder.
_Avoid_: Mode, Track

**Stage**:
One step of a Workflow (Setup, Grill, Prototype, Spec, Tickets, Loop, Retro), each with a state of current, done, skipped or pending.
_Avoid_: Phase, Step

### Workspace

**Space**:
A named workspace rooted at one repo, holding its own tabs and layouts.
_Avoid_: Session, Workspace (for this concept)
